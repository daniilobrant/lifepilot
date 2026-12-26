#import <Foundation/Foundation.h>
#import <ImageIO/ImageIO.h>
#import <CoreImage/CoreImage.h>
#import <Vision/Vision.h>
#import <CoreText/CoreText.h>
#include "GarmentCut.h"

static NSString *dominantColor(CGImageRef image) {
    enum { side = 40 };
    unsigned char pixels[side * side * 4] = {0};
    CGColorSpaceRef space = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
    CGContextRef context = CGBitmapContextCreate(pixels, side, side, 8, side * 4, space,
        kCGImageAlphaPremultipliedLast | kCGBitmapByteOrder32Big);
    CGColorSpaceRelease(space);
    if (!context) return @"";
    CGContextDrawImage(context, CGRectMake(0, 0, side, side), image);
    CGContextRelease(context);

    double counts[512] = {0}, red[512] = {0}, green[512] = {0}, blue[512] = {0};
    for (int y = 0; y < side; y++) for (int x = 0; x < side; x++) {
        unsigned char *p = pixels + 4 * (y * side + x);
        if (p[3] < 235) continue;
        int brightest = MAX(p[0], MAX(p[1], p[2]));
        int darkest = MIN(p[0], MIN(p[1], p[2]));
        double weight = (brightest - darkest > 32 ? 2 : 1);
        if (brightest > 230 && darkest > 218) weight *= .35;
        int bucket = (p[0] / 32) * 64 + (p[1] / 32) * 8 + p[2] / 32;
        counts[bucket] += weight;
        red[bucket] += p[0] * weight; green[bucket] += p[1] * weight; blue[bucket] += p[2] * weight;
    }
    int winner = 0;
    for (int i = 1; i < 512; i++) if (counts[i] > counts[winner]) winner = i;
    if (counts[winner] < 10) return @"";
    return [NSString stringWithFormat:@"#%02X%02X%02X",
        (int)(red[winner] / counts[winner]), (int)(green[winner] / counts[winner]), (int)(blue[winner] / counts[winner])];
}

// Two directional gradient hashes, evaluated on the uncropped image.
static NSString *imageFingerprint(CGImageRef image) {
    enum { side = 17 };
    unsigned char pixels[side * side] = {0}, bits[64] = {0};
    CGColorSpaceRef space = CGColorSpaceCreateDeviceGray();
    CGContextRef context = CGBitmapContextCreate(pixels, side, side, 8, side, space, (CGBitmapInfo)kCGImageAlphaNone);
    CGColorSpaceRelease(space);
    if (!context) return @"";
    CGContextSetGrayFillColor(context, 1, 1);
    CGContextFillRect(context, CGRectMake(0, 0, side, side));
    CGContextSetInterpolationQuality(context, kCGInterpolationHigh);
    CGContextDrawImage(context, CGRectMake(0, 0, side, side), image);
    CGContextRelease(context);
    for (int y = 0; y < 16; y++) for (int x = 0; x < 16; x++) {
        int pixel = y * side + x;
        int bit = y * 16 + x;
        if ((int)pixels[pixel] - pixels[pixel + 1] > 4) bits[bit / 8] |= (1 << (bit % 8));
        if ((int)pixels[pixel] - pixels[pixel + side] > 4) bits[32 + bit / 8] |= (1 << (bit % 8));
    }
    return [[NSData dataWithBytes:bits length:sizeof(bits)] base64EncodedStringWithOptions:0];
}


// Einheitliche Leinwand für jedes Teil: 4:5, transparent, gleicher Rand. So wirken alle Kacheln gleich groß.
enum { canvasWidth = 960, canvasHeight = 1200 };

typedef struct { int width, height; unsigned char *rgba; } Bitmap;

static Bitmap bitmapOf(CGImageRef image, int width, int height) {
    Bitmap map = { width, height, calloc((size_t)width * height, 4) };
    CGColorSpaceRef space = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
    CGContextRef context = CGBitmapContextCreate(map.rgba, width, height, 8, (size_t)width * 4, space,
        kCGImageAlphaPremultipliedLast | kCGBitmapByteOrder32Big);
    CGColorSpaceRelease(space);
    CGContextSetInterpolationQuality(context, kCGInterpolationHigh);
    CGContextDrawImage(context, CGRectMake(0, 0, width, height), image);
    CGContextRelease(context);
    return map;
}

static CGImageRef imageOf(Bitmap map) {
    CGColorSpaceRef space = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
    CGContextRef context = CGBitmapContextCreate(map.rgba, map.width, map.height, 8, (size_t)map.width * 4, space,
        kCGImageAlphaPremultipliedLast | kCGBitmapByteOrder32Big);
    CGImageRef image = CGBitmapContextCreateImage(context);
    CGContextRelease(context);
    CGColorSpaceRelease(space);
    return image;
}

// Deckkraft je Pixel aus der Vordergrundmaske (volle Bildgröße, 0–255). NULL ohne erkanntes Motiv.
static CGRect boundsOf(const unsigned char *alpha, int w, int h);
static unsigned char *foregroundAlpha(VNInstanceMaskObservation *subject, VNImageRequestHandler *handler, int width, int height) {
    if (!subject.allInstances.count) return NULL;
    CVPixelBufferRef buffer = [subject generateScaledMaskForImageForInstances:subject.allInstances fromRequestHandler:handler error:nil];
    if (!buffer) return NULL;
    unsigned char *alpha = calloc((size_t)width * height, 1);
    CVPixelBufferLockBaseAddress(buffer, kCVPixelBufferLock_ReadOnly);
    size_t w = CVPixelBufferGetWidth(buffer), h = CVPixelBufferGetHeight(buffer), stride = CVPixelBufferGetBytesPerRow(buffer);
    const unsigned char *base = CVPixelBufferGetBaseAddress(buffer);
    for (int y = 0; y < height; y++) for (int x = 0; x < width; x++) {
        const float *row = (const float *)(base + stride * MIN(h - 1, (size_t)y * h / height));
        float value = row[MIN(w - 1, (size_t)x * w / width)];
        alpha[(size_t)y * width + x] = (unsigned char)(255 * MAX(0, MIN(1, value)));
    }
    CVPixelBufferUnlockBaseAddress(buffer, kCVPixelBufferLock_ReadOnly);
    CVPixelBufferRelease(buffer);
    return alpha;
}

// Einfarbiger Studiohintergrund: vom Rand aus fluten. Rettet weiße Teile auf hellem Grund und feine Kanten.
static unsigned char *plainBackgroundAlpha(Bitmap map, double *evenness) {
    int w = map.width, h = map.height;
    double sum[3] = {0}, square[3] = {0};
    long count = 0;
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
        if (x > 2 && x < w - 3 && y > 2 && y < h - 3) { x = w - 4; continue; }
        unsigned char *p = map.rgba + 4 * ((size_t)y * w + x);
        for (int c = 0; c < 3; c++) { sum[c] += p[c]; square[c] += p[c] * p[c]; }
        count++;
    }
    double mean[3], spread = 0;
    for (int c = 0; c < 3; c++) { mean[c] = sum[c] / count; spread += sqrt(MAX(0, square[c] / count - mean[c] * mean[c])); }
    *evenness = spread / 3;
    if (*evenness > 7) return NULL;
    double limit = MAX(9, *evenness * 3 + 6);
    unsigned char *alpha = malloc((size_t)w * h);
    memset(alpha, 255, (size_t)w * h);
    int *stack = malloc(sizeof(int) * (size_t)w * h);
    long top = 0;
    #define PLAIN(i) ({ unsigned char *q = map.rgba + 4 * (size_t)(i); fabs(q[0]-mean[0]) + fabs(q[1]-mean[1]) + fabs(q[2]-mean[2]) < limit * 1.6; })
    for (int x = 0; x < w; x++) for (int side = 0; side < 2; side++) { int i = side ? (h - 1) * w + x : x; if (alpha[i] && PLAIN(i)) { alpha[i] = 0; stack[top++] = i; } }
    for (int y = 0; y < h; y++) for (int side = 0; side < 2; side++) { int i = y * w + (side ? w - 1 : 0); if (alpha[i] && PLAIN(i)) { alpha[i] = 0; stack[top++] = i; } }
    while (top) {
        int i = stack[--top], x = i % w, y = i / w;
        int next[4] = { x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y ? i - w : -1, y < h - 1 ? i + w : -1 };
        for (int n = 0; n < 4; n++) if (next[n] >= 0 && alpha[next[n]] && PLAIN(next[n])) { alpha[next[n]] = 0; stack[top++] = next[n]; }
    }
    #undef PLAIN
    free(stack);
    return alpha;
}

// Weiche Schlagschatten entfernen: von außen her Flächen im Farbton des Hintergrunds, die heller als das Teil sind und keine harte Kante haben.
static void dropShadow(Bitmap map, unsigned char *alpha) {
    int w = map.width, h = map.height;
    #define LUMA(i) (.299 * map.rgba[4 * (size_t)(i)] + .587 * map.rgba[4 * (size_t)(i) + 1] + .114 * map.rgba[4 * (size_t)(i) + 2])
    #define CHROMA(i) (MAX(map.rgba[4*(size_t)(i)], MAX(map.rgba[4*(size_t)(i)+1], map.rgba[4*(size_t)(i)+2])) - MIN(map.rgba[4*(size_t)(i)], MIN(map.rgba[4*(size_t)(i)+1], map.rgba[4*(size_t)(i)+2])))
    double back = 0, front = 0; long backs = 0, fronts = 0;
    for (int i = 0; i < w * h; i += 7) if (alpha[i] < 10) { back += LUMA(i); backs++; } else if (alpha[i] > 245) { front += LUMA(i); fronts++; }
    if (!backs || !fronts) return;
    back /= backs; front /= fronts;
    // Nur bei deutlichem Helligkeitsabstand: helle Teile auf hellem Grund bleiben unangetastet.
    if (back < 170 || back - front < 70) return;
    double floor = front + (back - front) * .5, deep = front + (back - front) * .35;
    int *stack = malloc(sizeof(int) * (size_t)w * h);
    long top = 0, removed = 0;
    unsigned char *before = malloc((size_t)w * h);
    memcpy(before, alpha, (size_t)w * h);
    for (int y = 1; y < h - 1; y++) for (int x = 1; x < w - 1; x++) {
        int i = y * w + x;
        if (alpha[i] < 128 && (alpha[i-1] >= 128 || alpha[i+1] >= 128 || alpha[i-w] >= 128 || alpha[i+w] >= 128)) stack[top++] = i;
    }
    while (top) {
        int i = stack[--top], x = i % w, y = i / w;
        int next[4] = { x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y ? i - w : -1, y < h - 1 ? i + w : -1 };
        for (int n = 0; n < 4; n++) {
            int j = next[n];
            if (j < 0 || alpha[j] < 20 || LUMA(j) < deep || CHROMA(j) > (LUMA(j) < floor ? 14 : 26) || fabs(LUMA(j) - LUMA(i)) > 22) continue;
            alpha[j] = 0; stack[top++] = j; removed++;
        }
    }
    // Zu viel verschwunden: dann war es ein heller Teil des Kleidungsstücks, kein Schatten.
    if (removed > .3 * fronts * 7) memcpy(alpha, before, (size_t)w * h);
    // Eingeschlossener Hintergrund, etwa zwischen den Beinen einer Hose, deren Säume sich berühren: hohe, schmale Fläche in Hintergrundfarbe.
    CGRect box = boundsOf(alpha, w, h);
    memset(before, 0, (size_t)w * h);
    int *found = malloc(sizeof(int) * (size_t)w * h);
    #define EMPTY(i) (alpha[i] > 127 && !before[i] && fabs(LUMA(i) - back) < 12 && CHROMA(i) < 16)
    for (int start = 0; start < w * h && !CGRectIsNull(box); start++) {
        if (!EMPTY(start)) continue;
        long size = 0; int l = w, r = 0, t = h, b = 0;
        top = 0; stack[top++] = start; before[start] = 1;
        while (top) {
            int i = stack[--top], x = i % w, y = i / w;
            found[size++] = i; l = MIN(l, x); r = MAX(r, x); t = MIN(t, y); b = MAX(b, y);
            int next[4] = { x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y ? i - w : -1, y < h - 1 ? i + w : -1 };
            for (int n = 0; n < 4; n++) if (next[n] >= 0 && EMPTY(next[n])) { before[next[n]] = 1; stack[top++] = next[n]; }
        }
        if (b - t > .25 * box.size.height && b - t > 2.2 * (r - l)) for (long n = 0; n < size; n++) alpha[found[n]] = 0;
    }
    #undef EMPTY
    free(found);
    free(before);
    #undef LUMA
    #undef CHROMA
    free(stack);
}

// Nur zusammenhängende Flächen behalten, die groß genug sind (Schuhpaare ja, Etiketten und Schriftzüge nein).
static void keepLargeParts(unsigned char *alpha, int w, int h, double share) {
    size_t total = (size_t)w * h;
    int *label = calloc(total, sizeof(int)), *stack = malloc(sizeof(int) * total);
    long sizes[4096] = {0}, largest = 0;
    int parts = 0;
    for (size_t start = 0; start < total; start++) {
        if (alpha[start] < 128 || label[start] || parts >= 4095) continue;
        parts++;
        long top = 0;
        stack[top++] = (int)start; label[start] = parts;
        while (top) {
            int i = stack[--top], x = i % w, y = i / w;
            sizes[parts]++;
            int next[4] = { x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y ? i - w : -1, y < h - 1 ? i + w : -1 };
            for (int n = 0; n < 4; n++) if (next[n] >= 0 && alpha[next[n]] >= 128 && !label[next[n]]) { label[next[n]] = parts; stack[top++] = next[n]; }
        }
        largest = MAX(largest, sizes[parts]);
    }
    unsigned char *keep = calloc(total, 1);
    for (size_t i = 0; i < total; i++) if (label[i] && sizes[label[i]] >= largest * share) keep[i] = 1;
    // Weiche Kanten an behaltenen Flächen bleiben erhalten.
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
        size_t i = (size_t)y * w + x;
        if (keep[i] || !alpha[i]) continue;
        BOOL near = NO;
        for (int dy = -2; dy <= 2 && !near; dy++) for (int dx = -2; dx <= 2; dx++) {
            int nx = x + dx, ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < w && ny < h && keep[(size_t)ny * w + nx]) { near = YES; break; }
        }
        if (!near) alpha[i] = 0;
    }
    free(keep); free(label); free(stack);
}

// Rand einziehen und weichzeichnen, damit kein heller Saum vom alten Hintergrund stehen bleibt.
static void cleanEdge(unsigned char *alpha, int w, int h) {
    size_t total = (size_t)w * h;
    unsigned char *copy = malloc(total);
    memcpy(copy, alpha, total);
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
        int low = 255;
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
            int nx = x + dx, ny = y + dy;
            low = MIN(low, nx < 0 || ny < 0 || nx >= w || ny >= h ? copy[(size_t)y * w + x] : copy[(size_t)ny * w + nx]);
        }
        alpha[(size_t)y * w + x] = low;
    }
    memcpy(copy, alpha, total);
    for (int y = 1; y < h - 1; y++) for (int x = 1; x < w - 1; x++) {
        int sum = 0;
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) sum += copy[(size_t)(y + dy) * w + x + dx];
        alpha[(size_t)y * w + x] = sum / 9;
    }
    free(copy);
}

// Farbsaum vom Untergrund ersetzen: Randpixel übernehmen Schicht für Schicht die Farbe des Stoffs direkt dahinter.
static void recolorEdge(Bitmap map, const unsigned char *alpha, int depth) {
    int w = map.width, h = map.height;
    size_t total = (size_t)w * h;
    unsigned char *layer = calloc(total, 1), *next = malloc(total);
    for (size_t i = 0; i < total; i++) layer[i] = alpha[i] > 250;
    for (int round = 0; round < depth; round++) {
        memcpy(next, layer, total);
        for (int y = 1; y < h - 1; y++) for (int x = 1; x < w - 1; x++) {
            size_t i = (size_t)y * w + x;
            if (layer[i] && !(layer[i-1] && layer[i+1] && layer[i-w] && layer[i+w])) next[i] = 0;
        }
        memcpy(layer, next, total);
    }
    for (int round = 0; round < depth + 8; round++) {
        memcpy(next, layer, total);
        for (int y = 1; y < h - 1; y++) for (int x = 1; x < w - 1; x++) {
            size_t i = (size_t)y * w + x;
            if (layer[i] || !alpha[i]) continue;
            int sum[3] = {0}, count = 0;
            for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
                size_t j = (size_t)(y + dy) * w + x + dx;
                if (!layer[j]) continue;
                for (int c = 0; c < 3; c++) sum[c] += map.rgba[4 * j + c];
                count++;
            }
            if (!count) continue;
            for (int c = 0; c < 3; c++) map.rgba[4 * i + c] = sum[c] / count;
            next[i] = 1;
        }
        memcpy(layer, next, total);
    }
    free(layer); free(next);
}

static CGRect boundsOf(const unsigned char *alpha, int w, int h) {
    int left = w, right = -1, top = h, bottom = -1;
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) if (alpha[(size_t)y * w + x] > 40) {
        left = MIN(left, x); right = MAX(right, x); top = MIN(top, y); bottom = MAX(bottom, y);
    }
    return right < 0 ? CGRectNull : CGRectMake(left, top, right - left + 1, bottom - top + 1);
}

// Anteil jeder Bildkante, an der das Motiv anstößt. Ein angeschnittenes Teil ist kein vollständiges Produktfoto.
static double croppedShare(const unsigned char *alpha, int w, int h) {
    long sides[4] = {0};
    for (int x = 0; x < w; x++) { sides[0] += alpha[x + w] > 128; sides[1] += alpha[(size_t)(h - 2) * w + x] > 128; }
    for (int y = 0; y < h; y++) { sides[2] += alpha[(size_t)y * w + 1] > 128; sides[3] += alpha[(size_t)y * w + w - 2] > 128; }
    return MAX(MAX((double)sides[0] / w, (double)sides[1] / w), MAX((double)sides[2] / h, (double)sides[3] / h));
}

static NSArray *palette(Bitmap map, const unsigned char *alpha) {
    double counts[512] = {0}, sums[512][3] = {{0}}, total = 0;
    for (size_t i = 0; i < (size_t)map.width * map.height; i += 3) {
        if (alpha[i] < 230) continue;
        unsigned char *p = map.rgba + 4 * i;
        int bucket = (p[0] / 32) * 64 + (p[1] / 32) * 8 + p[2] / 32;
        counts[bucket]++; total++;
        for (int c = 0; c < 3; c++) sums[bucket][c] += p[c];
    }
    NSMutableArray *found = [NSMutableArray array];
    for (int round = 0; round < 5 && total; round++) {
        int best = 0;
        for (int i = 1; i < 512; i++) if (counts[i] > counts[best]) best = i;
        if (counts[best] / total < .05) break;
        [found addObject:@{@"hex":[NSString stringWithFormat:@"#%02X%02X%02X", (int)(sums[best][0] / counts[best]), (int)(sums[best][1] / counts[best]), (int)(sums[best][2] / counts[best])],
            @"share":@(round(counts[best] / total * 100) / 100)}];
        counts[best] = 0;
    }
    return found;
}

// Freigestelltes Teil mittig auf die gemeinsame Leinwand setzen.
static CGImageRef onCanvas(Bitmap map, const unsigned char *alpha, CGRect box) {
    Bitmap cut = { map.width, map.height, calloc((size_t)map.width * map.height, 4) };
    for (size_t i = 0; i < (size_t)map.width * map.height; i++) for (int c = 0; c < 4; c++)
        { int was = map.rgba[4 * i + 3]; cut.rgba[4 * i + c] = c == 3 ? alpha[i] : (unsigned char)(was ? MIN(255, map.rgba[4 * i + c] * 255 / was) * alpha[i] / 255 : 0); }
    CGImageRef whole = imageOf(cut), part = CGImageCreateWithImageInRect(whole, box);
    CGImageRelease(whole); free(cut.rgba);
    CGColorSpaceRef space = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
    CGContextRef context = CGBitmapContextCreate(NULL, canvasWidth, canvasHeight, 8, canvasWidth * 4, space,
        kCGImageAlphaPremultipliedLast | kCGBitmapByteOrder32Big);
    CGColorSpaceRelease(space);
    CGContextSetInterpolationQuality(context, kCGInterpolationHigh);
    double scale = MIN(canvasWidth * .88 / box.size.width, canvasHeight * .88 / box.size.height);
    CGSize size = CGSizeMake(box.size.width * scale, box.size.height * scale);
    CGContextDrawImage(context, CGRectMake((canvasWidth - size.width) / 2, (canvasHeight - size.height) / 2, size.width, size.height), part);
    CGImageRelease(part);
    CGImageRef result = CGBitmapContextCreateImage(context);
    CGContextRelease(context);
    return result;
}

static double skinShare(Bitmap map, const unsigned char *alpha) {
    long skin = 0, total = 0;
    for (size_t i = 0; i < (size_t)map.width * map.height; i++) {
        if (alpha[i] < 200) continue;
        total++;
        double r = map.rgba[4*i], g = map.rgba[4*i+1], b = map.rgba[4*i+2];
        double cb = 128 - .168736*r - .331264*g + .5*b, cr = 128 + .5*r - .418688*g - .081312*b;
        if (cb > 77 && cb < 127 && cr > 137 && cr < 173 && r > 60) skin++;
    }
    return total ? (double)skin / total : 0;
}

static CGImageRef loadImage(const char *path, int side) {
    NSURL *url = [NSURL fileURLWithPath:[NSString stringWithUTF8String:path]];
    CGImageSourceRef source = CGImageSourceCreateWithURL((__bridge CFURLRef)url, NULL);
    if (!source) return NULL;
    NSDictionary *options = @{
        (__bridge NSString *)kCGImageSourceCreateThumbnailFromImageAlways: @YES,
        (__bridge NSString *)kCGImageSourceCreateThumbnailWithTransform: @YES,
        (__bridge NSString *)kCGImageSourceThumbnailMaxPixelSize: @(side),
    };
    CGImageRef image = CGImageSourceCreateThumbnailAtIndex(source, 0, (__bridge CFDictionaryRef)options);
    CFRelease(source);
    return image;
}

static BOOL writeImage(CGImageRef image, const char *path, CFStringRef type, double quality) {
    NSURL *output = [NSURL fileURLWithPath:[NSString stringWithUTF8String:path]];
    CGImageDestinationRef file = CGImageDestinationCreateWithURL((__bridge CFURLRef)output, type, 1, NULL);
    if (!file) return NO;
    CGImageDestinationAddImage(file, image, (__bridge CFDictionaryRef)@{(__bridge NSString *)kCGImageDestinationLossyCompressionQuality:@(quality)});
    BOOL saved = CGImageDestinationFinalize(file);
    CFRelease(file);
    return saved;
}

// Nummerierter Kontaktbogen: Feld 0 ist die Vorlage, danach die Treffer in Reihenfolge.
static int contactSheet(int count, const char *paths[], const char *output) {
    enum { cellWidth = 300, cellHeight = 380, columns = 5 };
    int rows = (count + columns - 1) / columns, width = columns * cellWidth, height = rows * cellHeight;
    CGColorSpaceRef space = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
    CGContextRef context = CGBitmapContextCreate(NULL, width, height, 8, 0, space, kCGImageAlphaNoneSkipLast | kCGBitmapByteOrder32Big);
    CGColorSpaceRelease(space);
    CGContextSetRGBFillColor(context, .86, .88, .87, 1);
    CGContextFillRect(context, CGRectMake(0, 0, width, height));
    CTFontRef font = CTFontCreateWithName(CFSTR("Helvetica-Bold"), 30, NULL);
    for (int i = 0; i < count; i++) {
        double x = (i % columns) * cellWidth, y = height - (i / columns + 1) * cellHeight;
        CGContextSetRGBStrokeColor(context, .5, .5, .5, 1);
        CGContextStrokeRect(context, CGRectMake(x, y, cellWidth, cellHeight));
        CGImageRef image = loadImage(paths[i], 700);
        if (image) {
            double w = CGImageGetWidth(image), h = CGImageGetHeight(image), scale = MIN((cellWidth - 12) / w, (cellHeight - 48) / h);
            CGContextDrawImage(context, CGRectMake(x + (cellWidth - w * scale) / 2, y + 4 + (cellHeight - 48 - h * scale) / 2, w * scale, h * scale), image);
            CGImageRelease(image);
        }
        NSAttributedString *label = [[NSAttributedString alloc] initWithString:i ? [@(i) stringValue] : @"Vorlage"
            attributes:@{(__bridge NSString *)kCTFontAttributeName:(__bridge id)font}];
        CTLineRef line = CTLineCreateWithAttributedString((__bridge CFAttributedStringRef)label);
        CGContextSetTextPosition(context, x + 10, y + cellHeight - 34);
        CTLineDraw(line, context);
        CFRelease(line);
    }
    CFRelease(font);
    CGImageRef sheet = CGBitmapContextCreateImage(context);
    CGContextRelease(context);
    BOOL saved = writeImage(sheet, output, CFSTR("public.jpeg"), .86);
    CGImageRelease(sheet);
    return saved ? 0 : 2;
}

// Bildmerkmal des freigestellten Teils (auf Weiß), damit ähnliche Produktfotos lokal vorsortiert werden können.
static NSString *featurePrint(CGImageRef cut) {
    CGColorSpaceRef space = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
    CGContextRef context = CGBitmapContextCreate(NULL, 384, 480, 8, 0, space, kCGImageAlphaNoneSkipLast | kCGBitmapByteOrder32Big);
    CGColorSpaceRelease(space);
    CGContextSetRGBFillColor(context, 1, 1, 1, 1);
    CGContextFillRect(context, CGRectMake(0, 0, 384, 480));
    CGContextDrawImage(context, CGRectMake(0, 0, 384, 480), cut);
    CGImageRef flat = CGBitmapContextCreateImage(context);
    CGContextRelease(context);
    VNGenerateImageFeaturePrintRequest *request = [VNGenerateImageFeaturePrintRequest new];
    [[[VNImageRequestHandler alloc] initWithCGImage:flat options:@{}] performRequests:@[request] error:nil];
    CGImageRelease(flat);
    VNFeaturePrintObservation *print = request.results.firstObject;
    return print && print.elementType == VNElementTypeFloat ? [print.data base64EncodedStringWithOptions:0] : @"";
}

typedef struct { double x, y; BOOL seen; } Joint;
static Joint jointOf(VNHumanBodyPoseObservation *pose, VNHumanBodyPoseObservationJointName name, int w, int h) {
    VNRecognizedPoint *point = [pose recognizedPointForJointName:name error:nil];
    return (Joint){ point.location.x * w, (1 - point.location.y) * h, point.confidence > .2 };
}
static void paintLine(unsigned char *seeds, int w, int h, Joint a, Joint b, double from, double to, double radius, unsigned char value, const unsigned char *inside) {
    if (!a.seen || !b.seen) return;
    double x0 = a.x + (b.x - a.x) * from, y0 = a.y + (b.y - a.y) * from, x1 = a.x + (b.x - a.x) * to, y1 = a.y + (b.y - a.y) * to;
    for (int y = MAX(0, (int)(MIN(y0, y1) - radius)); y < MIN(h, MAX(y0, y1) + radius + 1); y++)
        for (int x = MAX(0, (int)(MIN(x0, x1) - radius)); x < MIN(w, MAX(x0, x1) + radius + 1); x++) {
            double length = pow(x1-x0,2) + pow(y1-y0,2), t = length ? MAX(0, MIN(1, ((x-x0)*(x1-x0) + (y-y0)*(y1-y0)) / length)) : 0;
            if (hypot(x - x0 - t*(x1-x0), y - y0 - t*(y1-y0)) <= radius && inside[y*w+x] > 127) seeds[y*w+x] = value;
        }
}

// Grobe Maske (w × h) am großen Bild ausrichten: kantentreue Vergrößerung. Gibt cut frei.
static unsigned char *refineCut(CGImageRef image, const unsigned char *subject, unsigned char *cut, int w, int h) {
    int W = (int)CGImageGetWidth(image), H = (int)CGImageGetHeight(image);
    double scale = (double)w / W;
    unsigned char *grey = calloc((size_t)w * h, 4);
    for (int i = 0; i < w * h; i++) { grey[4*i] = grey[4*i+1] = grey[4*i+2] = cut[i] ? 255 : 0; grey[4*i+3] = 255; }
    CGImageRef coarse = imageOf((Bitmap){ w, h, grey });
    free(grey); free(cut);
    CIImage *guide = [CIImage imageWithCGImage:image];
    CIImage *mask = [[CIImage imageWithCGImage:coarse] imageByApplyingTransform:CGAffineTransformMakeScale((double)W / w, (double)H / h)];
    CIFilter *filter = [CIFilter filterWithName:@"CIGuidedFilter"];
    [filter setValue:mask forKey:kCIInputImageKey]; [filter setValue:guide forKey:@"inputGuideImage"];
    [filter setValue:@(MAX(3, 3 / scale)) forKey:kCIInputRadiusKey]; [filter setValue:@0.0004 forKey:@"inputEpsilon"];
    CIImage *fine = filter.outputImage ?: mask;
    CGImageRef drawn = [[CIContext context] createCGImage:fine fromRect:CGRectMake(0, 0, W, H)];
    CGImageRelease(coarse);
    if (!drawn) return NULL;
    Bitmap big = bitmapOf(drawn, W, H);
    CGImageRelease(drawn);
    unsigned char *alpha = malloc((size_t)W * H);
    for (size_t i = 0; i < (size_t)W * H; i++) { double v = (big.rgba[4*i] / 255.0 - .35) / .3; v = MAX(0, MIN(1, v)); alpha[i] = MIN(255 * v * v * (3 - 2 * v), subject[i]); }
    free(big.rgba);
    return alpha;
}

// Umriss vom Modell („x,y;x,y|x,y“, Anteile 0–1: Umriss des Teils | Punkte, die nicht dazugehören). Der Umriss ist grob, die Kante bestimmt das Bild.
static unsigned char *outlinedGarment(CGImageRef image, const unsigned char *subject, const char *outline) {
    int W = (int)CGImageGetWidth(image), H = (int)CGImageGetHeight(image);
    double scale = MIN(1, 440.0 / MAX(W, H));
    int w = W * scale, h = H * scale, count = 0, others = 0;
    double px[80], py[80], ox[40], oy[40];
    const char *at = outline;
    BOOL second = NO;
    while (*at) {
        char *end;
        double x = strtod(at, &end);
        if (end == at || *end != ',') return NULL;
        at = end + 1;
        double y = strtod(at, &end);
        if (end == at || !(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return NULL;
        if (second) { if (others < 40) { ox[others] = x * w; oy[others++] = y * h; } }
        else if (count < 80) { px[count] = x * w; py[count++] = y * h; }
        at = end;
        if (*at == '|') { second = YES; at++; } else if (*at == ';') at++; else if (*at) return NULL;
    }
    if (count < 6) return NULL;
    Bitmap small = bitmapOf(image, w, h);
    unsigned char *seeds = calloc((size_t)w * h, 1), *cut = malloc((size_t)w * h);
    double band = .022 * MAX(w, h);
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
        if (subject && subject[(size_t)MIN(H-1, (int)(y/scale)) * W + MIN(W-1, (int)(x/scale))] < 90) continue;
        BOOL inside = NO;
        double distance = 1e9;
        for (int i = 0, j = count - 1; i < count; j = i++) {
            if ((py[i] > y) != (py[j] > y) && x < (px[j] - px[i]) * (y - py[i]) / (py[j] - py[i]) + px[i]) inside = !inside;
            double dx = px[j] - px[i], dy = py[j] - py[i], length = dx * dx + dy * dy, t = length ? MAX(0, MIN(1, ((x - px[i]) * dx + (y - py[i]) * dy) / length)) : 0;
            distance = MIN(distance, hypot(x - px[i] - t * dx, y - py[i] - t * dy));
        }
        seeds[y*w+x] = inside ? (distance > band ? 3 : 2) : (distance > band ? 0 : 1);
        for (int i = 0; i < others; i++) if (hypot(x - ox[i], y - oy[i]) < band * .7) seeds[y*w+x] = 0;
    }
    garmentCut(small.rgba, w, h, seeds, cut);
    free(small.rgba); free(seeds);
    return refineCut(image, subject, cut, w, h);
}

// kind: top, outer, coat, bottom. Liefert die Deckkraft in Bildgröße oder NULL, wenn die Haltung nicht reicht.
static unsigned char *wornGarment(CGImageRef image, const unsigned char *subject, VNHumanBodyPoseObservation *pose, VNFaceObservation *face, const char *kind) {
    int W = (int)CGImageGetWidth(image), H = (int)CGImageGetHeight(image);
    double scale = MIN(1, 440.0 / MAX(W, H));
    int w = W * scale, h = H * scale;
    Joint neck = jointOf(pose, VNHumanBodyPoseObservationJointNameNeck, w, h);
    Joint ls = jointOf(pose, VNHumanBodyPoseObservationJointNameLeftShoulder, w, h), rs = jointOf(pose, VNHumanBodyPoseObservationJointNameRightShoulder, w, h);
    Joint le = jointOf(pose, VNHumanBodyPoseObservationJointNameLeftElbow, w, h), re = jointOf(pose, VNHumanBodyPoseObservationJointNameRightElbow, w, h);
    Joint lw = jointOf(pose, VNHumanBodyPoseObservationJointNameLeftWrist, w, h), rw = jointOf(pose, VNHumanBodyPoseObservationJointNameRightWrist, w, h);
    Joint lh = jointOf(pose, VNHumanBodyPoseObservationJointNameLeftHip, w, h), rh = jointOf(pose, VNHumanBodyPoseObservationJointNameRightHip, w, h);
    Joint lk = jointOf(pose, VNHumanBodyPoseObservationJointNameLeftKnee, w, h), rk = jointOf(pose, VNHumanBodyPoseObservationJointNameRightKnee, w, h);
    Joint la = jointOf(pose, VNHumanBodyPoseObservationJointNameLeftAnkle, w, h), ra = jointOf(pose, VNHumanBodyPoseObservationJointNameRightAnkle, w, h);
    BOOL bottom = !strcmp(kind, "bottom"), coat = !strcmp(kind, "coat"), outer = coat || !strcmp(kind, "outer");
    if (bottom ? !(lh.seen && rh.seen && (lk.seen || rk.seen)) : !(ls.seen && rs.seen)) return NULL;
    double span = bottom ? hypot(lh.x - rh.x, lh.y - rh.y) * 1.5 : hypot(ls.x - rs.x, ls.y - rs.y);
    if (span < 24) return NULL;
    Bitmap small = bitmapOf(image, w, h);
    unsigned char *inside = malloc((size_t)w * h), *seeds = malloc((size_t)w * h), *cut = malloc((size_t)w * h);
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) inside[y*w+x] = subject[(size_t)MIN(H-1, (int)(y/scale)) * W + MIN(W-1, (int)(x/scale))];
    for (int i = 0; i < w * h; i++) seeds[i] = inside[i] > 90 ? 1 : 0;
    double shoulderY = (ls.y + rs.y) / 2, middle = (ls.x + rs.x) / 2;
    double hipY = lh.seen && rh.seen ? (lh.y + rh.y) / 2 : shoulderY + span * 1.45;
    Joint chest = { middle, shoulderY + span * .3, YES }, belly = { lh.seen && rh.seen ? (lh.x + rh.x) / 2 : middle, shoulderY + (hipY - shoulderY) * .72, YES };
    if (bottom) {
        paintLine(seeds, w, h, lh, lk, .05, .95, span * .22, 3, inside); paintLine(seeds, w, h, rh, rk, .05, .95, span * .22, 3, inside);
        paintLine(seeds, w, h, lk, la, 0, .75, span * .13, 3, inside); paintLine(seeds, w, h, rk, ra, 0, .75, span * .13, 3, inside);
        double foot = la.seen || ra.seen ? MAX(la.seen ? la.y : 0, ra.seen ? ra.y : 0) + span * .16 : h;
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) if (y < hipY - span * .62 || y > foot) seeds[y*w+x] = 0;
    } else {
        if (!outer) paintLine(seeds, w, h, chest, belly, 0, 1, span * .24, 3, inside);
        double arm = span * (outer ? .11 : .07);
        paintLine(seeds, w, h, ls, le, .1, outer ? .95 : .3, arm, 3, inside); paintLine(seeds, w, h, rs, re, .1, outer ? .95 : .3, arm, 3, inside);
        if (outer) {
            paintLine(seeds, w, h, le, lw, .05, .6, arm * .8, 3, inside); paintLine(seeds, w, h, re, rw, .05, .6, arm * .8, 3, inside);
            Joint a = { ls.x + (middle - ls.x) * .3, shoulderY + span * .25, YES }, b = { rs.x + (middle - rs.x) * .3, a.y, YES };
            Joint c = { a.x, shoulderY + (hipY - shoulderY) * .8, YES }, d = { b.x, c.y, YES };
            paintLine(seeds, w, h, a, c, 0, 1, span * .06, 2, inside); paintLine(seeds, w, h, b, d, 0, 1, span * .06, 2, inside);
        }
        double end = coat ? (lk.seen || rk.seen ? MAX(lk.y, rk.y) + span * 1.0 : h) : hipY + span * (outer ? .75 : .5);
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) if (y > end) seeds[y*w+x] = 0;
        if (!coat) { double deep = hipY + span * (outer ? .55 : .3); paintLine(seeds, w, h, (Joint){lh.x, deep, lh.seen}, lk, 0, 1, span * .12, 0, inside); paintLine(seeds, w, h, (Joint){rh.x, deep, rh.seen}, rk, 0, 1, span * .12, 0, inside); }
        // Kopf und Hände gehören nie dazu.
        if (face) {
            CGRect box = CGRectMake(face.boundingBox.origin.x * w, (1 - CGRectGetMaxY(face.boundingBox)) * h, face.boundingBox.size.width * w, face.boundingBox.size.height * h);
            for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
                if (y < CGRectGetMaxY(box) - box.size.height * .04) seeds[y*w+x] = y > CGRectGetMaxY(box) - box.size.height * .3 && fabs(x - CGRectGetMidX(box)) > box.size.width * .8 ? MIN(1, seeds[y*w+x]) : 0;
            }
        } else if (neck.seen) for (int y = 0; y < MIN(h, neck.y - span * .28); y++) memset(seeds + y * w, 0, w);
        Joint wrists[2] = { lw, rw }, elbows[2] = { le, re };
        for (int i = 0; i < 2; i++) if (wrists[i].seen && elbows[i].seen) {
            double dx = wrists[i].x - elbows[i].x, dy = wrists[i].y - elbows[i].y;
            Joint tip = { wrists[i].x + dx * .5, wrists[i].y + dy * .5, YES }, start = { wrists[i].x + dx * .16, wrists[i].y + dy * .16, YES };
            for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
                double length = pow(tip.x-start.x,2) + pow(tip.y-start.y,2) + 1e-6, t = MAX(0, MIN(1, ((x-start.x)*(tip.x-start.x) + (y-start.y)*(tip.y-start.y)) / length));
                double r = small.rgba[4*(y*w+x)], g = small.rgba[4*(y*w+x)+1], b = small.rgba[4*(y*w+x)+2];
                BOOL skin = r > 90 && r > g + 14 && g > b + 4 && r - b < 130;
                if (skin && hypot(x - start.x - t*(tip.x-start.x), y - start.y - t*(tip.y-start.y)) < span * .17) seeds[y*w+x] = 0;
            }
        }
    }
    // Das Teil selbst einmal grob markieren: Farben nahe an den sicheren Flächen.
    garmentCut(small.rgba, w, h, seeds, cut);
    free(small.rgba); free(inside); free(seeds);
    return refineCut(image, subject, cut, w, h);
}

// Anteil der größten zusammenhängenden Fläche: zwei lose Hälften einer offenen Jacke fallen so auf.
static double largestShare(const unsigned char *alpha, int w, int h) {
    unsigned char *seen = calloc((size_t)w * h, 1);
    int *stack = malloc(sizeof(int) * (size_t)w * h);
    long total = 0, best = 0;
    for (int start = 0; start < w * h; start++) {
        if (seen[start] || alpha[start] < 128) continue;
        long top = 0, size = 0;
        stack[top++] = start; seen[start] = 1;
        while (top) {
            int i = stack[--top], x = i % w, y = i / w; size++;
            int next[4] = { x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y ? i - w : -1, y < h - 1 ? i + w : -1 };
            for (int n = 0; n < 4; n++) if (next[n] >= 0 && !seen[next[n]] && alpha[next[n]] >= 128) { seen[next[n]] = 1; stack[top++] = next[n]; }
        }
        total += size; best = MAX(best, size);
    }
    free(seen); free(stack);
    return total ? (double)best / total : 0;
}

// Wie spiegelgleich ist der Umriss? Saubere Produktfotos von Oberteilen und Hosen sind es fast ganz, Schattenreste und Ausrisse nicht.
static double mirrorShare(const unsigned char *alpha, int w, int h) {
    CGRect box = boundsOf(alpha, w, h);
    if (CGRectIsNull(box)) return 0;
    int left = box.origin.x, right = CGRectGetMaxX(box) - 1, top = box.origin.y, bottom = CGRectGetMaxY(box) - 1, reach = MAX(1, (right - left) / 16);
    double best = 0;
    for (int shift = -reach; shift <= reach; shift += MAX(1, reach / 6)) {
        long both = 0, any = 0;
        for (int y = top; y <= bottom; y += 2) for (int x = left - reach; x <= right + reach; x += 2) {
            int m = left + right + shift - x;
            BOOL a = x >= 0 && x < w && alpha[(size_t)y * w + x] > 127, b = m >= 0 && m < w && alpha[(size_t)y * w + m] > 127;
            both += a && b; any += a || b;
        }
        if (any) best = MAX(best, (double)both / any);
    }
    return best;
}

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        if (argc >= 4 && argc <= 20 && strcmp(argv[1], "sheet") == 0) return contactSheet(argc - 3, argv + 3, argv[2]);
        BOOL guided = argc == 5 && strcmp(argv[3], "outline") == 0;
        if (argc != 3 && argc != 4 && !guided) return 2;
        BOOL fullPhoto = argc == 4 && strcmp(argv[3], "full") == 0;
        NSURL *url = [NSURL fileURLWithPath:[NSString stringWithUTF8String:argv[1]]];
        CGImageSourceRef source = CGImageSourceCreateWithURL((__bridge CFURLRef)url, NULL);
        if (!source) return 2;
        NSDictionary *size = CFBridgingRelease(CGImageSourceCopyPropertiesAtIndex(source, 0, NULL));
        unsigned long long width = [size[(__bridge NSString *)kCGImagePropertyPixelWidth] unsignedLongLongValue];
        unsigned long long height = [size[(__bridge NSString *)kCGImagePropertyPixelHeight] unsignedLongLongValue];
        if (!width || !height || width > 10000 || height > 10000 || width * height > 32000000) {
            CFRelease(source);
            return 2;
        }
        NSDictionary *options = @{
            (__bridge NSString *)kCGImageSourceCreateThumbnailFromImageAlways: @YES,
            (__bridge NSString *)kCGImageSourceCreateThumbnailWithTransform: @YES,
            (__bridge NSString *)kCGImageSourceThumbnailMaxPixelSize: @(fullPhoto ? 1600 : 1400),
        };
        CGImageRef image = CGImageSourceCreateThumbnailAtIndex(source, 0, (__bridge CFDictionaryRef)options);
        CFRelease(source);
        if (!image) return 2;

        if (fullPhoto) {
            NSURL *output = [NSURL fileURLWithPath:[NSString stringWithUTF8String:argv[2]]];
            CGImageDestinationRef file = CGImageDestinationCreateWithURL((__bridge CFURLRef)output, CFSTR("public.jpeg"), 1, NULL);
            BOOL saved = NO;
            if (file) {
                NSDictionary *properties = @{(__bridge NSString *)kCGImageDestinationLossyCompressionQuality: @0.83};
                CGImageDestinationAddImage(file, image, (__bridge CFDictionaryRef)properties);
                saved = CGImageDestinationFinalize(file);
                CFRelease(file);
            }
            CGImageRelease(image);
            return saved ? 0 : 2;
        }
        VNImageRequestHandler *handler = [[VNImageRequestHandler alloc] initWithCGImage:image options:@{}];
        VNRecognizeTextRequest *text = [VNRecognizeTextRequest new];
        text.recognitionLanguages = @[@"de-DE", @"en-US"];
        VNClassifyImageRequest *classifier = [VNClassifyImageRequest new];
        VNDetectHumanRectanglesRequest *humans = [VNDetectHumanRectanglesRequest new], *bodies = [VNDetectHumanRectanglesRequest new];
        humans.upperBodyOnly = YES;
        bodies.upperBodyOnly = NO;
        VNDetectFaceRectanglesRequest *faces = [VNDetectFaceRectanglesRequest new];
        VNDetectHumanHandPoseRequest *hands = [VNDetectHumanHandPoseRequest new];
        VNDetectHumanBodyPoseRequest *pose = [VNDetectHumanBodyPoseRequest new];
        VNGenerateForegroundInstanceMaskRequest *mask = [VNGenerateForegroundInstanceMaskRequest new];
        [handler performRequests:@[text] error:nil];
        [handler performRequests:@[classifier] error:nil];
        BOOL checkedPeople = [handler performRequests:@[humans, bodies, faces, hands, pose] error:nil];
        double human = 0, hand = 0, joints = 0;
        for (VNHumanObservation *entry in humans.results) human = MAX(human, entry.confidence);
        for (VNHumanObservation *entry in bodies.results) human = MAX(human, entry.confidence);
        for (VNHumanHandPoseObservation *entry in hands.results) hand = MAX(hand, entry.confidence);
        for (VNHumanBodyPoseObservation *entry in pose.results) {
            double sure = 0;
            for (VNRecognizedPoint *point in [entry recognizedPointsForJointsGroupName:VNHumanBodyPoseObservationJointsGroupNameAll error:nil].allValues) sure += point.confidence > .3;
            joints = MAX(joints, sure);
        }
        [handler performRequests:@[mask] error:nil];

        NSMutableArray *lines = [NSMutableArray array], *labels = [NSMutableArray array];
        for (VNRecognizedTextObservation *line in text.results) {
            NSString *value = [line topCandidates:1].firstObject.string;
            if (value.length && lines.count < 30) [lines addObject:value];
        }
        for (VNClassificationObservation *entry in classifier.results) {
            if (entry.confidence >= .1 && labels.count < 20) [labels addObject:entry.identifier];
        }
        int width2 = (int)CGImageGetWidth(image), height2 = (int)CGImageGetHeight(image);
        Bitmap map = bitmapOf(image, width2, height2);
        double evenness = 99;
        unsigned char *subject = foregroundAlpha(mask.results.firstObject, handler, width2, height2);
        unsigned char *plain = plainBackgroundAlpha(map, &evenness);
        long subjectArea = 0, plainArea = 0, both = 0;
        for (size_t i = 0; i < (size_t)width2 * height2; i++) {
            BOOL a = subject && subject[i] > 127, b = plain && plain[i] > 127;
            subjectArea += a; plainArea += b; both += a && b;
        }
        // Bereits freigestellte Bilder (transparenter Hintergrund) behalten ihre eigene Deckkraft.
        unsigned char *own = malloc((size_t)width2 * height2);
        long clear = 0;
        for (size_t i = 0; i < (size_t)width2 * height2; i++) { own[i] = map.rgba[4 * i + 3]; clear += own[i] < 10; }
        BOOL transparent = clear > .03 * width2 * height2;
        // Beide Verfahren vergleichen: Auf einfarbigem Grund ist das Fluten genauer, sonst entscheidet die Motiverkennung.
        NSString *method = @"none";
        unsigned char *alpha = NULL;
        if (transparent) { alpha = own; method = @"alpha"; }
        // Boden, Bettdecke oder Holz sind nie so gleichmäßig wie ein Studiohintergrund: dort gilt die Motiverkennung.
        else if (plain && (evenness < 3.5 || !subject || subjectArea < .02 * width2 * height2) && plainArea > .03 * width2 * height2 && plainArea < .9 * width2 * height2 && (!subject || both > .9 * subjectArea) && (!subject || plainArea < 1.25 * subjectArea)) { alpha = plain; method = @"plain"; }
        else if (subject && subjectArea > .02 * width2 * height2) { alpha = subject; method = @"subject"; }
        BOOL containsPerson = faces.results.count > 0 || human > .62 || hand > .6 || joints >= 4;
        const char *worn = argc == 4 && !strncmp(argv[3], "worn:", 5) ? argv[3] + 5 : NULL;
        unsigned char *garment = NULL;
        unsigned char *figure = transparent ? own : subject;
        if (worn && containsPerson && figure && pose.results.count) {
            garment = wornGarment(image, figure, pose.results.firstObject, faces.results.firstObject, worn);
            if (garment) { alpha = garment; method = @"worn"; }
        }
        if (guided && figure) {
            garment = outlinedGarment(image, figure, argv[4]);
            if (garment) { alpha = garment; method = @"worn"; }
        }
        double cropped = 1, fill = 0, skin = 0;
        NSArray *colors = @[];
        NSString *color = @"";
        CGImageRef product = NULL;
        if (alpha) {
            if (!transparent && !garment) dropShadow(map, alpha);
            keepLargeParts(alpha, width2, height2, garment ? .2 : .12);
            cropped = transparent && !garment ? 0 : croppedShare(alpha, width2, height2);
            if (!transparent || garment) cleanEdge(alpha, width2, height2);
            if (alpha == subject) recolorEdge(map, alpha, MAX(2, width2 / 260));
            CGRect box = boundsOf(alpha, width2, height2);
            if (!CGRectIsNull(box) && box.size.width > 40 && box.size.height > 40) {
                long area = 0;
                for (size_t i = 0; i < (size_t)width2 * height2; i++) area += alpha[i] > 127;
                fill = area / (box.size.width * box.size.height);
                skin = skinShare(map, alpha);
                colors = palette(map, alpha);
                product = onCanvas(map, alpha, box);
                color = dominantColor(product);
            }
        }
        // Eine Kapuzenjacke ohne Träger hat menschliche Umrisse, aber weder Gesicht, Hände, Gelenke noch Haut.
        if (product && !faces.results.count && joints < 4 && skin < (hand > .6 ? .005 : .02)) containsPerson = NO;
        if (!color.length && !subjectArea) color = dominantColor(image);
        NSURL *output = [NSURL fileURLWithPath:[NSString stringWithUTF8String:argv[2]]];
        CGImageDestinationRef file = CGImageDestinationCreateWithURL((__bridge CFURLRef)output, CFSTR("public.png"), 1, NULL);
        BOOL saved = NO;
        if (file) {
            BOOL preserveFrame = argc == 4 && strcmp(argv[3], "product") == 0;
            CGImageDestinationAddImage(file, preserveFrame || !product ? image : product, NULL);
            saved = CGImageDestinationFinalize(file);
            CFRelease(file);
        }
        NSString *feature = imageFingerprint(image);
        BOOL cutout = product != NULL;
        NSString *print = cutout ? featurePrint(product) : @"";
        double mirror = cutout ? mirrorShare(alpha, width2, height2) : 0;
        double whole = cutout ? largestShare(alpha, width2, height2) : 0;
        CGImageRelease(product);
        CGImageRelease(image);
        free(map.rgba); free(subject); free(plain); free(own); free(garment);
        if (!saved) return 2;
        #define TWO(v) @(round((v) * 100) / 100)
        NSData *json = [NSJSONSerialization dataWithJSONObject:@{@"lines":lines, @"labels":labels, @"color":color, @"feature":feature, @"containsPerson":@(containsPerson), @"checkedPeople":@(checkedPeople),
            @"cutout":@(cutout), @"print":print, @"method":method, @"cropped":TWO(cropped), @"whole":TWO(whole), @"fill":TWO(fill), @"mirror":TWO(mirror), @"skin":TWO(skin), @"palette":colors,
            @"width":@(width2), @"height":@(height2), @"evenness":TWO(MIN(evenness, 99)),
            @"signals":@{@"face":@(faces.results.count), @"human":TWO(human), @"hand":TWO(hand), @"joints":@(joints)}}
            options:0 error:nil];
        if (!json) return 2;
        fwrite(json.bytes, 1, json.length, stdout);
    }
    return 0;
}
