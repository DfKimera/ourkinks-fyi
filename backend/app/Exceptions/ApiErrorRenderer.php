<?php

namespace App\Exceptions;

use Illuminate\Http\Exceptions\PostTooLargeException;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

/**
 * Gives all API errors the same form. It never puts the details of an internal error in a response.
 */
class ApiErrorRenderer
{
    public function render(Throwable $e): JsonResponse
    {
        $error = match (true) {
            $e instanceof ApiException => $e,
            $e instanceof ValidationException => new ApiException(422, 'invalid', 'The request is not valid.', ['errors' => $e->errors()]),
            $e instanceof PostTooLargeException => new ApiException(413, 'payload_too_large', 'The request is too large.'),
            $e instanceof HttpExceptionInterface => $this->fromHttp($e),
            default => new ApiException(500, 'server_error', 'The server had an error.'),
        };

        return new JsonResponse(
            ['code' => $error->errorCode, 'message' => $error->getMessage(), ...$error->extra],
            $error->status,
            [...$error->headers, 'Cache-Control' => 'no-store'],
        );
    }

    private function fromHttp(HttpExceptionInterface $e): ApiException
    {
        [$code, $message] = match ($e->getStatusCode()) {
            404 => ['not_found', 'Not found.'],
            405 => ['method_not_allowed', 'The method is not allowed.'],
            413 => ['payload_too_large', 'The request is too large.'],
            429 => ['rate_limited', 'There are too many requests.'],
            503 => ['unavailable', 'The server is not available.'],
            default => [$e->getStatusCode() >= 500 ? 'server_error' : 'bad_request', 'The request failed.'],
        };

        return new ApiException($e->getStatusCode(), $code, $message, headers: $e->getHeaders());
    }
}
