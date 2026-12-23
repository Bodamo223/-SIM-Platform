<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Shared\Api\ApiResponse;
use App\Shared\Api\DecimalId;
use App\Shared\Api\DecimalIdRule;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Validator;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

final class SharedApiContractTest extends TestCase
{
    private const FIRST_UNSAFE_ID = '9007199254740993';

    private const MAX_DATABASE_ID = '18446744073709551615';

    protected function setUp(): void
    {
        parent::setUp();

        Route::post('/__test/decimal-ids/{id}', static function (Request $request, string $id) {
            $validator = Validator::make(
                ['id' => $id, 'related_id' => $request->input('related_id')],
                ['id' => ['required', new DecimalIdRule], 'related_id' => ['required', new DecimalIdRule]],
            );

            if ($validator->fails()) {
                return ApiResponse::error('INVALID_ID', 'Invalid database ID.', 422, $validator->errors()->toArray());
            }

            return ApiResponse::success(new JsonResource([
                'id' => DecimalId::serialize(DecimalId::parse($id)),
                'related' => new JsonResource([
                    'id' => DecimalId::serialize(DecimalId::parse($request->input('related_id'))),
                ]),
                'optional_id' => DecimalId::serialize(null),
                'student_id' => '00001234',
                'count' => 4,
                'token' => '001opaque',
            ]), 201);
        });
    }

    public function test_large_ids_round_trip_through_nested_resources_without_converting_other_values(): void
    {
        $this->postJson('/__test/decimal-ids/'.self::FIRST_UNSAFE_ID, ['related_id' => self::MAX_DATABASE_ID])
            ->assertCreated()
            ->assertExactJson([
                'data' => [
                    'id' => self::FIRST_UNSAFE_ID,
                    'related' => ['id' => self::MAX_DATABASE_ID],
                    'optional_id' => null,
                    'student_id' => '00001234',
                    'count' => 4,
                    'token' => '001opaque',
                ],
            ]);
    }

    public function test_safe_json_integer_is_accepted_and_returned_as_a_string(): void
    {
        $this->postJson('/__test/decimal-ids/'.self::MAX_DATABASE_ID, ['related_id' => 9007199254740991])
            ->assertCreated()
            ->assertJsonPath('data.id', self::MAX_DATABASE_ID)
            ->assertJsonPath('data.related.id', '9007199254740991');
    }

    #[DataProvider('invalidBodyIds')]
    public function test_invalid_body_ids_return_field_errors(mixed $value): void
    {
        $this->postJson('/__test/decimal-ids/1', ['related_id' => $value])
            ->assertUnprocessable()
            ->assertJsonPath('code', 'INVALID_ID')
            ->assertJsonValidationErrors(['related_id']);
    }

    /** @return iterable<string, array{mixed}> */
    public static function invalidBodyIds(): iterable
    {
        yield 'leading zero' => ['01'];
        yield 'zero' => ['0'];
        yield 'negative' => [-1];
        yield 'unsafe integer' => [9007199254740992];
        yield 'scientific notation' => ['1e2'];
        yield 'fraction' => [1.5];
        yield 'overflow' => ['18446744073709551616'];
        yield 'unicode digits' => ['١٢'];
        yield 'boolean' => [true];
        yield 'array' => [['1']];
        yield 'null' => [null];
    }

    public function test_route_id_above_unsigned_bigint_max_returns_field_errors(): void
    {
        $this->postJson('/__test/decimal-ids/18446744073709551616', ['related_id' => '1'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['id']);
    }

    public function test_whole_valued_json_float_returns_field_errors(): void
    {
        $this->call(
            'POST',
            '/__test/decimal-ids/1',
            server: ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'],
            content: '{"related_id":1.0}',
        )->assertUnprocessable()->assertJsonValidationErrors(['related_id']);
    }

    public function test_paginated_laravel_resources_keep_data_links_and_meta(): void
    {
        Route::get('/__test/decimal-ids', static function () {
            $paginator = new LengthAwarePaginator([
                ['id' => DecimalId::serialize(self::MAX_DATABASE_ID)],
            ], 2, 1, 1);

            return JsonResource::collection($paginator);
        });

        $this->getJson('/__test/decimal-ids')
            ->assertOk()
            ->assertJsonStructure(['data', 'links', 'meta'])
            ->assertJsonPath('data.0.id', self::MAX_DATABASE_ID)
            ->assertJsonPath('meta.total', 2);
    }

    public function test_error_response_keeps_status_and_retry_header(): void
    {
        Route::get('/__test/decimal-ids/throttled', static fn () => ApiResponse::error(
            'RATE_LIMITED',
            'Retry later.',
            429,
            headers: ['Retry-After' => '30'],
        ));

        $this->getJson('/__test/decimal-ids/throttled')
            ->assertTooManyRequests()
            ->assertHeader('Retry-After', '30')
            ->assertExactJson(['message' => 'Retry later.', 'code' => 'RATE_LIMITED']);
    }

    public function test_no_content_response_has_an_empty_body(): void
    {
        Route::delete('/__test/decimal-ids/1', static fn () => ApiResponse::noContent());

        $this->deleteJson('/__test/decimal-ids/1')->assertNoContent();
    }
}
