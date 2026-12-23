<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\CatalogueVersion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CatalogueController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $catalogue = CatalogueVersion::latestPublished() ?? throw ApiException::notFound();

        $response = new JsonResponse($catalogue->payload);
        $response->setEtag(hash('sha256', (string) $response->getContent()));
        $response->headers->set('Cache-Control', 'no-cache');
        $response->isNotModified($request);

        return $response;
    }
}
