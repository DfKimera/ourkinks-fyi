<?php

namespace App\Support;

/**
 * The names of the groups in the catalogue parameters.
 */
final class ParameterSchema
{
    /** Lists of options with an ID and a label. */
    public const array OPTION_LISTS = ['genders', 'orientations', 'presentations', 'kinkPositions', 'limits'];

    /** Lists of options that also have a number. */
    public const array ROLE_LISTS = ['dominanceRoles', 'positionRoles'];

    public const array SCALES = ['interest', 'experience', 'willingness'];

    public const int SCALE_MAX = 5;

    public const array COMPARISON = ['conflictMin', 'strongMin', 'matchMin', 'exploreMin', 'lowExperienceMax', 'mismatchGap'];
}
