<?php

use App\Actions\Catalogue\PublishCatalogue;
use App\Models\Kink;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * The old text and the new text for each kink.
     */
    private const array TEXTS = [
        'analingus-rimming' => [' It can spread infections, so clean first or use a dental dam.', ''],
        'deep-throating-includes-strap-on' => [' The person who receives must be able to stop at any time.', ''],
        'anal-sex' => [' Go slowly and use a lot of lubricant.', ''],
        'cock-rings' => [' Do not wear one for more than 30 minutes.', ''],
        'food-used-during-sex-penetration' => [' Keep sugar and oil away from the vagina and condoms.', ''],
        'creampies' => [' Talk about STIs and pregnancy first.', ''],
        'menstruation-sex' => [' Blood can carry infections, so talk about protection.', ''],
        'golden-showers-drinking' => [' It can carry infections and some medications.', ''],
        'brown-showers' => [' The risk of infection is high.', ''],
        'rope-bondage' => [' Keep safety scissors near, and check for numbness.', ''],
        'breast-bondage' => [' Loosen it if the skin becomes cold or dark.', ''],
        'genital-bondage' => [' Loosen it if the skin becomes cold or dark.', ''],
        'mummification' => [' The person gets hot quickly, so keep the nose and mouth free and stay with them.', ''],
        'saran-wrap' => [' It traps heat, so keep it short and give water.', ''],
        'vacu-seal' => [' Never leave them alone, and keep the breathing tube clear.', ''],
        'bondage-outdoors' => [' Think about cold, sun, insects and people who pass.', ''],
        'slings-swings' => [' Check the weight limit and the fixing point.', ''],
        'boxing-closeting' => [' Make sure that there is air, and stay near.', ''],
        'suspension' => [' Falls and nerve damage are real risks, so learn from an experienced person.', ''],
        'suspension-inverted' => [' Keep it very short, because of the pressure in the head.', ''],
        'full-head-hoods' => [' Make sure that the person can breathe easily.', ''],
        'gas-masks' => [' Never block the air.', ''],
        'beating-hard' => [' Keep away from the kidneys, spine and neck.', ''],
        'face-slapping-light' => [' Hold the head still, and keep away from the ear and eye.', ''],
        'face-slapping-hard' => [' It can hurt the jaw, ear or neck.', ''],
        'punching-hard' => [' Keep away from the head, spine and organs.', ''],
        'trampling' => [' Keep the weight off the neck, spine and belly.', ''],
        'belt-strap' => [' Do not hit with the buckle.', ''],
        'whipping' => [' Whips can cut the skin, so practice on a pillow first.', ''],
        'bastinado' => [' The feet have many small bones, so stay light.', ''],
        'nipple-clamps' => [' Take them off after 15 minutes or less.', ''],
        'cock-and-ball-torture' => [' The testicles are easily damaged, so build up slowly.', ''],
        'riding-the-horse' => [' Keep it short and support the feet.', ''],
        'hot-waxing' => [' Use candles for wax play, because other candles can burn the skin.', ''],
        'hot-oils' => [' Test the temperature first.', ''],
        'ice-cubes-being-inserted' => [' Melt the sharp edges first, and use only small pieces.', ''],
        'fireplay' => [' Burns are a real risk, so learn from an experienced person and keep a wet towel near.', ''],
        'electricity' => [' Do not use it with a heart condition, and never use a TENS unit above the waist.', ''],
        'needles' => [' Blood is present, so use gloves.', ''],
        'injections' => [' Learn from a medical professional.', ''],
        'cutting' => [' There is a risk of infection and scars. This is not a way to cope with difficult feelings.', ''],
        'scarification' => [' Go to a professional.', ''],
        'branding' => [' Go to a professional.', ''],
        'speculums-anal' => [' Use a clean one with lubricant.', ''],
        'speculums-vaginal' => [' Use a clean one with lubricant.', ''],
        'dilation-testicle' => [' This has a high medical risk, so learn from an experienced person.', ''],
        'urethral-sounds' => [' They must be sterile and must go in without force.', ''],
        'catheterization' => [' It must be sterile, and it needs training.', ''],
        'enemas' => [' Use body-warm water and small amounts.', ''],
        'chastity-belts' => [' Take it off if there is pain or swelling.', ''],
        'bathroom-use-control' => [' Do not hold for a long time, because it can cause infections.', ''],
        'food-choice-directed-eating' => [' Do not do this if either person had an eating disorder.', ''],
        'leash-lead-private' => [' Do not pull at the neck.', ''],
        'fursuit-body' => [' It gets hot, so drink water.', ''],
        'latex' => [' Avoid it if you have a latex allergy.', ''],
        'corsets' => [' Do not lace it so tight that you cannot breathe.', ''],
        'butt-plugs' => ['Toys that stay in the anus. They have a wide base, so that they cannot slip inside.', 'Toys with a wide base that stay in the anus.'],
        'anal-beads' => ['A string or rod of beads that goes into the anus and is pulled out slowly. It must have a ring or wide base.', 'A string or rod of beads that goes into the anus and is pulled out slowly.'],
        'fisting-anal' => ['Slowly putting a full hand into the anus. It needs time, trust, gloves and a lot of lubricant.', 'Slowly putting a full hand into the anus, with a lot of lubricant.'],
        'fisting-vaginal' => ['Slowly putting a full hand into the vagina. It needs time, trust and a lot of lubricant.', 'Slowly putting a full hand into the vagina, with a lot of lubricant.'],
        'duct-tape' => ['Bondage with tape. Put cling film or clothes below it, or use bondage tape that does not stick to skin.', 'Bondage with tape, on the skin or over clothes or cling film.'],
        'cuffs' => ['Bands around the wrists or ankles that can be connected. Soft, wide cuffs are safer than narrow metal ones.', 'Bands around the wrists or ankles that can be connected, from soft leather to metal.'],
        'douching' => ['Rinsing the anus before sex. Doctors advise against rinsing the vagina.', 'Rinsing the anus or vagina, often before sex.'],
        'gun-play' => ['A scene with a gun as a threat. Use only a fake gun. Never use a real one, also when you think it is empty.', 'A scene with a fake gun as a threat.'],
        'breath-control' => ['One person decides when the other can breathe, for example with a hand over the mouth. There is no fully safe way to do this, and it can kill.', 'One person decides when the other can breathe, for example with a hand over the mouth. This can be fatal.'],
        'choking' => ['Pressure on the neck. It can cause brain damage or death, also some time after the scene. There is no fully safe way to do this.', 'Pressure on the neck. This can be fatal, also some time after the scene.'],
        'asphyxiation' => ['Taking away air until a person is dizzy or faints. It can kill. There is no safe way to do this, and never do it alone.', 'Taking away air until a person is dizzy or faints. This can be fatal.'],
    ];

    /**
     * Removes safety advice from the explanations on a site that has the old text. Other changes
     * from an administrator stay. The seeder fills a new site.
     */
    public function up(): void
    {
        $changed = false;

        foreach (Kink::query()->whereIn('slug', array_keys(self::TEXTS))->get() as $kink) {
            [$old, $new] = self::TEXTS[$kink->slug];
            $kink->explanation = str_replace($old, $new, (string) $kink->explanation);

            if ($kink->isDirty('explanation')) {
                $kink->save();
                $changed = true;
            }
        }

        if ($changed) {
            app(PublishCatalogue::class)->handle();
        }
    }

    public function down(): void
    {
        // The earlier versions stay in the catalogue_versions table.
    }
};
