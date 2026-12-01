<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Saves and deletes admin-uploaded product photos.
 *
 * - With CLOUDINARY_URL set, photos go to Cloudinary and the product stores the full
 *   image URL. Use this on any host whose disk is wiped or read-only (Vercel, Render's
 *   free plan), or uploads vanish.
 * - Without it, photos are saved to public/uploads/ and the product stores
 *   "uploads/<file>", as before. Fine for local development.
 *
 * Cloudinary is called through its HTTP API, so no SDK is needed.
 * See https://cloudinary.com/documentation/image_upload_api_reference
 */
class ProductImageStore
{
    public const UPLOAD_DIR = 'uploads';

    private const CLOUD_FOLDER = 'abiooshop/products';

    /** Served images: automatic format and quality, at most 1200px wide. */
    private const DELIVERY = 'f_auto,q_auto,c_limit,w_1200';

    public function store(UploadedFile $file): string
    {
        $cloud = $this->cloudinary();

        if ($cloud === null) {
            if (config('services.cloudinary.required')) {
                throw new RuntimeException('Set CLOUDINARY_URL: Vercel cannot save uploaded files to disk.');
            }

            return $this->storeLocally($file);
        }

        $params = ['public_id' => self::CLOUD_FOLDER.'/'.Str::uuid(), 'timestamp' => time()];

        $response = Http::asMultipart()
            ->attach('file', $file->getContent(), $file->getClientOriginalName())
            ->post("https://api.cloudinary.com/v1_1/{$cloud['name']}/image/upload", $this->sign($params, $cloud))
            ->throw();

        // Serve a resized, modern-format version instead of the original upload.
        return Str::replaceFirst('/image/upload/', '/image/upload/'.self::DELIVERY.'/', $response->json('secure_url'));
    }

    /**
     * Delete a photo this class stored. Seeded photos (images/products/...) and
     * anything unrecognised are left alone.
     */
    public function delete(?string $path): void
    {
        if (! $path) {
            return;
        }

        if (str_starts_with($path, self::UPLOAD_DIR.'/')) {
            $fullPath = public_path($path);
            if (is_file($fullPath)) {
                @unlink($fullPath);
            }

            return;
        }

        $cloud = $this->cloudinary();
        $publicId = $cloud ? $this->publicIdFromUrl($path, $cloud['name']) : null;

        if ($publicId !== null) {
            // A failed delete only leaves an unused file behind, so don't fail the request.
            Http::asForm()->post(
                "https://api.cloudinary.com/v1_1/{$cloud['name']}/image/destroy",
                $this->sign(['public_id' => $publicId, 'timestamp' => time()], $cloud),
            );
        }
    }

    private function storeLocally(UploadedFile $file): string
    {
        $dir = public_path(self::UPLOAD_DIR);
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        $name = Str::uuid().'.'.$file->extension();
        $file->move($dir, $name);

        return self::UPLOAD_DIR.'/'.$name;
    }

    /** "https://res.cloudinary.com/<cloud>/image/upload/<transforms>/v123/<id>.jpg" -> "<id>" */
    private function publicIdFromUrl(string $url, string $cloudName): ?string
    {
        // Transformations and the version (v123) can sit between /upload/ and the id.
        $pattern = '#^https://res\.cloudinary\.com/'.preg_quote($cloudName, '#')
            .'/image/upload/(?:.*/)?('.preg_quote(self::CLOUD_FOLDER, '#').'/[^/.]+)\.\w+$#';

        return preg_match($pattern, $url, $m) ? $m[1] : null;
    }

    /** Signed request body: https://cloudinary.com/documentation/authentication_signatures */
    private function sign(array $params, array $cloud): array
    {
        ksort($params);
        $toSign = urldecode(http_build_query($params));

        return $params + [
            'api_key' => $cloud['key'],
            'signature' => sha1($toSign.$cloud['secret']),
        ];
    }

    /** Parse CLOUDINARY_URL ("cloudinary://<key>:<secret>@<cloud name>"). */
    private function cloudinary(): ?array
    {
        $url = config('services.cloudinary.url');
        if (! $url) {
            return null;
        }

        $parts = parse_url(trim($url));
        if (($parts['scheme'] ?? null) !== 'cloudinary' || empty($parts['user']) || empty($parts['pass']) || empty($parts['host'])) {
            throw new RuntimeException('CLOUDINARY_URL must look like cloudinary://<api key>:<api secret>@<cloud name>.');
        }

        return [
            'key' => urldecode($parts['user']),
            'secret' => urldecode($parts['pass']),
            'name' => $parts['host'],
        ];
    }
}
