// Schneidet ein Kleidungsstück aus einem Modelfoto: Startflächen aus der Körperhaltung, danach Farbtrennung per Graph-Schnitt.
// Läuft vollständig lokal. Arbeitet auf einer kleinen Kopie, die Kante wird später am großen Bild verfeinert.
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <float.h>

// ---------- Farbmodell: fünf Gauß-Komponenten je Seite ----------
enum { kComponents = 5 };
typedef struct { double weight, mean[3], inverse[3][3], factor; } Gaussian;
typedef struct { Gaussian part[kComponents]; } ColorModel;

static double gaussianDensity(const Gaussian *g, const double *c) {
    if (g->weight <= 0) return 0;
    double d[3] = { c[0] - g->mean[0], c[1] - g->mean[1], c[2] - g->mean[2] }, sum = 0;
    for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) sum += d[i] * g->inverse[i][j] * d[j];
    return g->factor * exp(-.5 * sum);
}
static double modelCost(const ColorModel *m, const double *c) {
    double sum = 0;
    for (int k = 0; k < kComponents; k++) sum += m->part[k].weight * gaussianDensity(&m->part[k], c);
    return -log(sum + 1e-12);
}
static void fitModel(ColorModel *m, const double *colors, const unsigned char *use, int total) {
    double centers[kComponents][3] = {{0}};
    int picked = 0, members = 0;
    for (int i = 0; i < total; i++) members += use[i] != 0;
    if (!members) { memset(m, 0, sizeof *m); return; }
    int first = -1;
    for (int i = 0, n = 0; i < total; i++) if (use[i] && n++ == members / 2) { first = i; break; }
    memcpy(centers[picked++], colors + 3 * first, sizeof centers[0]);
    // Startpunkte weit auseinander wählen (feste Reihenfolge, daher jedes Mal dasselbe Ergebnis).
    while (picked < kComponents) {
        double best = -1; int at = first;
        for (int i = 0; i < total; i += 3) if (use[i]) {
            double near = DBL_MAX;
            for (int k = 0; k < picked; k++) { double s = 0; for (int c = 0; c < 3; c++) s += pow(colors[3*i+c] - centers[k][c], 2); near = fmin(near, s); }
            if (near > best) { best = near; at = i; }
        }
        memcpy(centers[picked++], colors + 3 * at, sizeof centers[0]);
    }
    int *label = malloc(sizeof(int) * total);
    for (int round = 0; round < 8; round++) {
        double sums[kComponents][3] = {{0}}; long counts[kComponents] = {0};
        for (int i = 0; i < total; i++) if (use[i]) {
            double near = DBL_MAX; int k0 = 0;
            for (int k = 0; k < kComponents; k++) { double s = 0; for (int c = 0; c < 3; c++) s += pow(colors[3*i+c] - centers[k][c], 2); if (s < near) { near = s; k0 = k; } }
            label[i] = k0; counts[k0]++;
            for (int c = 0; c < 3; c++) sums[k0][c] += colors[3*i+c];
        }
        for (int k = 0; k < kComponents; k++) if (counts[k]) for (int c = 0; c < 3; c++) centers[k][c] = sums[k][c] / counts[k];
    }
    for (int k = 0; k < kComponents; k++) {
        Gaussian *g = &m->part[k];
        double cov[3][3] = {{0}}; long count = 0;
        for (int i = 0; i < total; i++) if (use[i] && label[i] == k) {
            count++;
            for (int a = 0; a < 3; a++) for (int b = 0; b < 3; b++) cov[a][b] += (colors[3*i+a] - centers[k][a]) * (colors[3*i+b] - centers[k][b]);
        }
        g->weight = (double)count / members;
        if (count < 4) { g->weight = 0; continue; }
        for (int a = 0; a < 3; a++) for (int b = 0; b < 3; b++) cov[a][b] = cov[a][b] / count + (a == b ? 6 : 0);
        double det = cov[0][0]*(cov[1][1]*cov[2][2]-cov[1][2]*cov[2][1]) - cov[0][1]*(cov[1][0]*cov[2][2]-cov[1][2]*cov[2][0]) + cov[0][2]*(cov[1][0]*cov[2][1]-cov[1][1]*cov[2][0]);
        for (int a = 0; a < 3; a++) for (int b = 0; b < 3; b++) {
            int r1 = (b+1)%3, r2 = (b+2)%3, c1 = (a+1)%3, c2 = (a+2)%3;
            g->inverse[a][b] = (cov[r1][c1]*cov[r2][c2] - cov[r1][c2]*cov[r2][c1]) / det;
        }
        g->factor = 1 / sqrt(det);
        memcpy(g->mean, centers[k], sizeof g->mean);
    }
    free(label);
}

// ---------- Maximaler Fluss (Dinic) auf dem Pixelgitter ----------
typedef struct { int to; float cap; } Edge;
typedef struct { int nodes, *first, *next, count; Edge *edges; } Graph;
static void addEdge(Graph *g, int a, int b, double ab, double ba) {
    g->edges[g->count] = (Edge){ b, (float)ab }; g->next[g->count] = g->first[a]; g->first[a] = g->count++;
    g->edges[g->count] = (Edge){ a, (float)ba }; g->next[g->count] = g->first[b]; g->first[b] = g->count++;
}
static void minimumCut(Graph *g, int source, int sink, unsigned char *side) {
    int n = g->nodes, *level = malloc(sizeof(int)*n), *turn = malloc(sizeof(int)*n), *queue = malloc(sizeof(int)*n), *path = malloc(sizeof(int)*n);
    for (;;) {
        for (int i = 0; i < n; i++) level[i] = -1;
        int head = 0, tail = 0;
        level[source] = 0; queue[tail++] = source;
        while (head < tail) {
            int v = queue[head++];
            for (int e = g->first[v]; e >= 0; e = g->next[e]) if (g->edges[e].cap > 1e-3 && level[g->edges[e].to] < 0) { level[g->edges[e].to] = level[v] + 1; queue[tail++] = g->edges[e].to; }
        }
        if (level[sink] < 0) break;
        memcpy(turn, g->first, sizeof(int)*n);
        int depth = 0, v = source;
        for (;;) {
            if (v == sink) {
                float flow = FLT_MAX; int weak = 0;
                for (int i = 0; i < depth; i++) if (g->edges[path[i]].cap < flow) { flow = g->edges[path[i]].cap; weak = i; }
                for (int i = 0; i < depth; i++) { g->edges[path[i]].cap -= flow; g->edges[path[i]^1].cap += flow; }
                depth = weak; v = g->edges[path[weak]^1].to;
                continue;
            }
            int e = turn[v];
            while (e >= 0 && !(g->edges[e].cap > 1e-3 && level[g->edges[e].to] == level[v] + 1)) e = g->next[e];
            turn[v] = e;
            if (e >= 0) { path[depth++] = e; v = g->edges[e].to; }
            else { if (!depth) break; level[v] = -1; depth--; v = g->edges[path[depth]^1].to; turn[v] = g->next[turn[v]]; }
        }
    }
    for (int i = 0; i < n; i++) side[i] = level[i] >= 0;
    free(level); free(turn); free(queue); free(path);
}

// seeds: 0 sicher weg, 1 eher weg, 2 eher Teil, 3 sicher Teil. Ergebnis: 1 = Teil.
static void garmentCut(const unsigned char *rgba, int w, int h, unsigned char *seeds, unsigned char *result) {
    int total = w * h;
    double *colors = malloc(sizeof(double) * 3 * total);
    for (int i = 0; i < total; i++) for (int c = 0; c < 3; c++) colors[3*i+c] = rgba[4*i+c];
    unsigned char *use = malloc(total), *side = malloc(total + 2);
    double beta = 0; long pairs = 0;
    static const int dx[4] = {1, 0, 1, -1}, dy[4] = {0, 1, 1, 1};
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) for (int n = 0; n < 4; n++) {
        int nx = x + dx[n], ny = y + dy[n];
        if (nx < 0 || nx >= w || ny >= h) continue;
        double s = 0; for (int c = 0; c < 3; c++) s += pow(colors[3*(y*w+x)+c] - colors[3*(ny*w+nx)+c], 2);
        beta += s; pairs++;
    }
    beta = 1 / (2 * beta / pairs + 1e-6);
    for (int i = 0; i < total; i++) result[i] = seeds[i] >= 2;
    for (int round = 0; round < 5; round++) {
        ColorModel front, back;
        for (int i = 0; i < total; i++) use[i] = result[i];
        fitModel(&front, colors, use, total);
        // Der freie Studiohintergrund zählt kaum mit, sonst verdrängt er Hose, Haut und Haar aus dem Gegenmodell.
        for (int i = 0; i < total; i++) use[i] = !result[i] && (seeds[i] || i % 11 == 0);
        fitModel(&back, colors, use, total);
        Graph g = { total + 2, malloc(sizeof(int) * (total + 2)), malloc(sizeof(int) * (size_t)total * 12), 0, malloc(sizeof(Edge) * (size_t)total * 12) };
        for (int i = 0; i < g.nodes; i++) g.first[i] = -1;
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
            int i = y * w + x;
            double keep = seeds[i] == 3 ? 1e6 : seeds[i] == 0 ? 0 : modelCost(&back, colors + 3*i);
            double drop = seeds[i] == 0 ? 1e6 : seeds[i] == 3 ? 0 : modelCost(&front, colors + 3*i);
            double low = fmin(keep, drop); keep -= low; drop -= low;
            // Außerhalb der Person ist nichts zu entscheiden, das spart den Großteil der Rechenzeit.
            if (keep > 0) addEdge(&g, total, i, fmin(keep, 1e6), 0);
            if (drop > 0) addEdge(&g, i, total + 1, fmin(drop, 1e6), 0);
            for (int n = 0; n < 4; n++) {
                int nx = x + dx[n], ny = y + dy[n];
                if (nx < 0 || nx >= w || ny >= h) continue;
                int j = ny * w + nx;
                if (!seeds[i] && !seeds[j]) continue;
                double s = 0; for (int c = 0; c < 3; c++) s += pow(colors[3*i+c] - colors[3*j+c], 2);
                double link = 45 * exp(-beta * s) / (n > 1 ? 1.4142 : 1);
                addEdge(&g, i, j, link, link);
            }
        }
        minimumCut(&g, total, total + 1, side);
        long changed = 0;
        for (int i = 0; i < total; i++) { changed += result[i] != side[i]; result[i] = side[i]; }
        free(g.first); free(g.next); free(g.edges);
        if (changed < total / 2000) break;
    }
    free(colors); free(use); free(side);
}
