<?php

use App\Models\Product;
use App\Models\User;
use App\Services\ProductImageStore;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

const CLOUDINARY_TEST_URL = 'cloudinary://123456:s3cret@demo-cloud';

function imagesAdmin(): User
{
    $admin = User::factory()->create();
    $admin->forceFill(['role' => 'admin'])->save();

    return $admin;
}

function productForm(array $overrides = []): array
{
    return array_merge([
        'name' => 'Upload Tee',
        'description' => 'A shirt',
        'price' => 500,
        'stock' => 5,
        'collection' => 'the1975',
        'category' => 'shirts',
        'image' => UploadedFile::fake()->image('tee.png', 40, 40),
    ], $overrides);
}

/** Fake Cloudinary: uploads echo back a secure_url for the requested public_id. */
function fakeCloudinary(): void
{
    Http::fake([
        'api.cloudinary.com/v1_1/demo-cloud/image/upload' => function (Request $request) {
            $publicId = collect($request->data())->firstWhere('name', 'public_id')['contents'];

            return Http::response([
                'secure_url' => "https://res.cloudinary.com/demo-cloud/image/upload/v1700000000/{$publicId}.png",
            ]);
        },
        'api.cloudinary.com/v1_1/demo-cloud/image/destroy' => Http::response(['result' => 'ok']),
    ]);
}

test('without Cloudinary, uploads are saved to public/uploads and removed with the product', function () {
    config(['services.cloudinary.url' => null, 'services.cloudinary.required' => false]);

    $this->actingAs(imagesAdmin())->post('/admin/products', productForm())->assertRedirect('/admin/products');

    $product = Product::where('name', 'Upload Tee')->firstOrFail();
    $file = public_path($product->image);

    try {
        expect($product->image)->toMatch('#^uploads/[0-9a-f-]{36}\.png$#')
            ->and(is_file($file))->toBeTrue();

        $this->actingAs(imagesAdmin())->delete("/admin/products/{$product->id}");

        expect(is_file($file))->toBeFalse();
    } finally {
        @unlink($file);
    }
});

test('with Cloudinary, uploads go to Cloudinary with a valid signature', function () {
    config(['services.cloudinary.url' => CLOUDINARY_TEST_URL]);
    fakeCloudinary();

    $this->actingAs(imagesAdmin())->post('/admin/products', productForm())->assertRedirect('/admin/products');

    $product = Product::where('name', 'Upload Tee')->firstOrFail();
    expect($product->image)->toMatch(
        '#^https://res\.cloudinary\.com/demo-cloud/image/upload/f_auto,q_auto,c_limit,w_1200/v1700000000/abiooshop/products/[0-9a-f-]{36}\.png$#'
    );

    Http::assertSent(function (Request $request) {
        $fields = collect($request->data())->pluck('contents', 'name');
        $expected = sha1("public_id={$fields['public_id']}&timestamp={$fields['timestamp']}s3cret");

        return str_ends_with($request->url(), '/image/upload')
            && $fields['api_key'] === '123456'
            && $fields['signature'] === $expected;
    });
});

test('replacing or deleting a product removes its Cloudinary photo', function () {
    config(['services.cloudinary.url' => CLOUDINARY_TEST_URL]);
    fakeCloudinary();
    $admin = imagesAdmin();

    $this->actingAs($admin)->post('/admin/products', productForm());
    $product = Product::where('name', 'Upload Tee')->firstOrFail();
    $firstId = preg_replace('#^.*/(abiooshop/products/[^.]+)\.png$#', '$1', $product->image);

    $this->actingAs($admin)->put("/admin/products/{$product->id}", productForm());
    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/image/destroy') && $r['public_id'] === $firstId);

    $secondId = preg_replace('#^.*/(abiooshop/products/[^.]+)\.png$#', '$1', $product->fresh()->image);
    expect($secondId)->not->toBe($firstId);

    $this->actingAs($admin)->delete("/admin/products/{$product->id}");
    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/image/destroy') && $r['public_id'] === $secondId);
});

test('a photo still used by another product is kept', function () {
    config(['services.cloudinary.url' => CLOUDINARY_TEST_URL]);
    fakeCloudinary();
    $shared = 'https://res.cloudinary.com/demo-cloud/image/upload/v1/abiooshop/products/shared.png';
    $a = Product::create(array_merge(productForm(['name' => 'A']), ['image' => $shared]));
    Product::create(array_merge(productForm(['name' => 'B']), ['image' => $shared]));

    $this->actingAs(imagesAdmin())->delete("/admin/products/{$a->id}");

    Http::assertNotSent(fn (Request $r) => str_ends_with($r->url(), '/image/destroy'));
});

test('seeded photos and other URLs are never deleted', function () {
    config(['services.cloudinary.url' => CLOUDINARY_TEST_URL]);
    fakeCloudinary();
    $store = app(ProductImageStore::class);

    $store->delete('images/products/wknd/wknd_hoodie.png');
    $store->delete('https://res.cloudinary.com/someone-else/image/upload/v1/abiooshop/products/x.png');
    $store->delete('https://example.com/abiooshop/products/x.png');

    Http::assertNothingSent();
});

test('on Vercel, uploading without Cloudinary fails with a clear message', function () {
    config(['services.cloudinary.url' => null, 'services.cloudinary.required' => true]);

    app(ProductImageStore::class)->store(UploadedFile::fake()->image('tee.png'));
})->throws(RuntimeException::class, 'Set CLOUDINARY_URL');
