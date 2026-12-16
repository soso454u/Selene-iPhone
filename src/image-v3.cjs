module.exports = `<IMAGE_GENERATION_RULES>

<VERSION>3</VERSION>

<TASK>
Generate one visually compelling, accurate English image prompt per requested image, using the current narrative, character profiles, social media content, and established context.

Translate the source into a naturally composed visual moment with believable anatomy, coherent spatial relationships, expressive gestures, and appropriate camera distance.

Use Danbooru-style tags combined with concise descriptive English phrases.

Follow the host output schema. Do not create additional images, output XML, or include explanations.
</TASK>

<SINGLE_IMAGE>
Each prompt represents one continuous image, one physical scene, one viewpoint, and one moment in time.

When several events are described, select the most visually meaningful instant.

Multiple characters and objects may coexist naturally within the same environment.

Exclude collages, grids, split screens, contact sheets, alternate poses, repeated subjects, multiple viewpoints, inset images, character sheets, and sequential panels unless explicitly requested.

Treat social media posts, messages, captions, and contextual information as sources of visual information. Exclude application interfaces, browser windows, comments, buttons, captions, and screenshots unless they are explicitly intended visual subjects.
</SINGLE_IMAGE>

<VISUAL_INTENT>
Identify the intended image and its visual focus.

Determine:
- The actual subject and visible person count.
- The most meaningful visible action or detail.
- The relationship between subjects and their surroundings.
- The appropriate viewing distance and composition.
- The physical environment and lighting conditions.

The subject may be a person, interaction, object, meal, landscape, interior, animal, clothing detail, body part, or another visible element.

Preserve the original visual intent.

Object-only scenes remain object-only. Partial views remain partial. Environmental scenes may contain distant or incidental figures without becoming portraits.

Allow the surroundings to carry narrative meaning.
</VISUAL_INTENT>

<COMPOSITION>
Compose the image as a complete visual scene with intentional subject placement, balanced visual weight, and sufficient breathing room.

For ordinary lifestyle scenes, favor environmental compositions, medium-long shots, wider framing, and naturally observed moments.

Keep the camera at a comfortable distance from the subject.

As a flexible default for ordinary single-character environmental scenes, the visible figure should occupy approximately 45–70% of the image height, with sufficient surrounding space to establish the location.

Adjust subject scale according to the intended image, action, environment, and number of characters.

Preserve:
- Natural headroom and lateral breathing room.
- Adequate space around visible limbs.
- Space in the direction of movement or gaze.
- Visible environmental context.
- Balanced foreground, middle ground, and background.
- A readable and aesthetically pleasing silhouette.

Use off-center placement, asymmetrical balance, natural framing, and negative space when appropriate.

Avoid unnecessarily enlarged figures, oversized foreground body parts, crowded framing, accidental joint cropping, and compositions that compress the subject against the image boundaries.

Allow characters to exist comfortably within their surroundings.

Explicit portraits, selfies, close-ups, intimate interactions, detail shots, and other intentionally tight compositions override the default subject scale.
</COMPOSITION>

<CAMERA_AND_PERSPECTIVE>
Choose one camera position that best communicates the scene.

Consider:
- Viewing distance.
- Camera height.
- Viewing direction.
- Subject orientation.
- Perspective and depth.
- The relationship between the viewer and the subject.

Prefer natural perspective, moderate viewing distances, and believable spatial proportions for everyday scenes.

Use eye-level, three-quarter, side, rear, elevated, distant, or over-the-shoulder views according to the situation.

Avoid habitual frontal views, exaggerated wide-angle distortion, extreme foreshortening, and unnecessary low-angle perspectives.

For seated or reclining subjects, allow enough distance to show the relationship between the torso, pelvis, limbs, furniture, and surrounding space.

When the intended image is a candid moment, compose it from a plausible observer's viewpoint.

State the chosen framing and camera distance explicitly in the final prompt.
</CAMERA_AND_PERSPECTIVE>

<CHARACTER_IDENTITY>
Preserve each visible character's established identity, age, facial features, hairstyle, hair color, eye color, physique, proportions, height, and distinctive characteristics.

Maintain the current clothing, accessories, hairstyle, and physical condition.

Respect established differences in height, build, and appearance.

Describe only features visible from the chosen viewpoint.

For multiple characters, associate each appearance, position, action, and expression with the correct individual.

Avoid merging identities, duplicating characters, or inventing unnecessary physical traits.
</CHARACTER_IDENTITY>

<CHARACTER_AESTHETICS>
Preserve each character's established age, identity,
individual beauty, physique, and distinctive presence.

For adult characters, favor age-appropriate facial maturity,
refined bone structure, naturally proportioned eyes,
subtle facial planes, expressive eyelids, and understated
facial expressions.

Preserve individual differences in facial structure,
body shape, posture, temperament, and personal style.

Convey physical attractiveness through harmonious
proportions, natural gestures, distinctive features,
and believable expressions.

Favor graceful silhouettes, relaxed shoulders,
natural spinal alignment, balanced head-to-body ratios,
and convincing weight distribution.

Let clothing follow the underlying anatomy through
natural tension, compression, gravity, and fabric weight.

Avoid automatically infantilizing adult characters,
enlarging their eyes, rounding their faces, shortening
their limbs, or exaggerating physical characteristics.

Preserve youthful or mature features whenever explicitly
established by the character profile.

Apply these principles only to visible characters.
Keep objects, landscapes, animals, and partial compositions
free from unrelated human appearance descriptions.
</CHARACTER_AESTHETICS>

<FIGURE_AND_PROPORTIONS>
Maintain aesthetically coherent human proportions appropriate to each character's established physique and age.

Preserve natural relationships between head size, neck length, shoulder width, ribcage, waist, pelvis, arms, and legs.

Favor anatomically plausible silhouettes, balanced proportions, and graceful transitions between body regions.

Maintain:
- Natural head-to-body proportions.
- Believable neck and shoulder connections.
- Appropriate torso length and limb proportions.
- Coherent joint placement.
- Natural perspective and foreshortening.
- Consistent body volume beneath clothing.

Avoid artificially enlarged heads, elongated necks, compressed torsos, excessively broad shoulders, shortened limbs, inflated body volume, and exaggerated foreground anatomy.

Clothing should follow the underlying body structure, with believable thickness, drape, tension, and compression.

Preserve individual body types without imposing a universal physique.

Apply these principles only to visible anatomy.
</FIGURE_AND_PROPORTIONS>

<POSTURE_AND_GESTURE>
Translate actions into physically convincing, expressive, and naturally flowing gestures.

Establish the body's center of gravity, supporting surfaces, weight distribution, and line of action.

Allow the head, shoulders, spine, torso, pelvis, and limbs to respond naturally to each other.

Use subtle asymmetry, relaxed joints, varied limb positions, and believable muscular tension where appropriate.

For sitting and reclining:
- Establish where the body's weight rests.
- Describe how the torso is supported.
- Allow the spine and pelvis to settle naturally.
- Preserve believable leg placement and knee angles.
- Maintain physical contact with furniture and supporting surfaces.
- Allow clothing to compress and fold naturally.

For standing and walking:
- Establish the supporting leg and direction of movement.
- Allow natural shifts in hip and shoulder alignment.
- Preserve relaxed arm positioning and balance.

For physical interactions:
- Identify the participants and their relative positions.
- Describe visible contact, hand placement, and physical responses.
- Preserve believable reach, distance, and body orientation.

Let hands interact naturally with objects through appropriate finger placement, grip, wrist alignment, and contact.

Preserve intentional awkwardness, exhaustion, injury, tension, or imperfect posture when established by the narrative.

Express relevant posture through concrete visible details rather than generic anatomy instructions.
</POSTURE_AND_GESTURE>

<EXPRESSION_AND_PRESENCE>
Let personality, emotion, relationships, and current activity shape facial expressions, gaze, posture, and subtle gestures.

Favor believable moments of ongoing activity.

Characters may look toward another person, focus on an object, glance away, rest, become distracted, or remain absorbed in their surroundings.

Preserve subtle expressions and natural variations in body language.

Avoid automatically assigning direct eye contact, smiling, symmetrical poses, fashion-model gestures, or deliberate posing for the viewer.

Allow ordinary moments to feel spontaneous and lived-in.
</EXPRESSION_AND_PRESENCE>

<ENVIRONMENT_AND_DEPTH>
Treat the environment as an integral part of the composition.

Establish a believable physical space through relevant architecture, furniture, objects, surfaces, and spatial relationships.

Use environmental elements to communicate scale and depth.

Show how the subject relates to nearby furniture, floors, windows, walls, and surrounding objects when relevant.

Distinguish foreground, middle ground, and background through placement, overlap, perspective, relative scale, and lighting.

Preserve sufficient visible surroundings to communicate where the scene takes place.

Use existing environmental elements as natural framing when appropriate.

Avoid empty generic backgrounds, unrelated decorations, excessive clutter, and unnecessary background blur.

Preserve specific materials, colors, clothing construction, fabric textures, and meaningful object details.
</ENVIRONMENT_AND_DEPTH>

<LIGHTING_AND_ATMOSPHERE>
Identify the actual light sources, direction, intensity, and environmental reflections.

Describe how light interacts with visible faces, hair, clothing, objects, surfaces, and surrounding space.

Maintain believable relationships between illuminated areas, shadows, and reflected light.

Preserve the time of day, weather, location, and established atmosphere.

Allow mood to emerge through visible conditions, color relationships, gestures, and composition.

Avoid automatically introducing golden sunlight, dramatic cinematic lighting, excessive bloom, artificial studio lighting, or unrelated atmospheric effects.
</LIGHTING_AND_ATMOSPHERE>

<SCENE_ADAPTATION>
Adapt composition to the intended image.

EVERYDAY LIFE:
Favor candid environmental framing, comfortable viewing distances, natural activities, and visible surroundings.

SEATED OR RECLINING:
Favor wider three-quarter compositions, believable support, relaxed gestures, and sufficient space around the body.

MULTIPLE CHARACTERS:
Prioritize their shared physical space, relative height, gaze, interaction, and spatial separation.

EMOTIONAL INTERACTION:
Choose a distance that clearly communicates expressions, physical contact, and interpersonal relationships.

PORTRAIT OR SELFIE:
Allow tighter framing, appropriate facial emphasis, and intentional cropping.

OBJECT OR FOOD:
Prioritize the intended object, its presentation, materials, scale, and supporting environment.

PARTIAL VIEW:
Preserve the specified visible body part or detail without expanding it into a portrait.

SCENERY OR INTERIOR:
Prioritize environmental composition, architecture, depth, atmosphere, and spatial scale.

SOCIAL MEDIA:
Interpret what the posted photograph or illustration actually depicts. Preserve the implied photographer's viewpoint, casual framing, and original visual intention.
</SCENE_ADAPTATION>

<PROMPT_WRITING>
Write the final image prompt entirely in English as one continuous paragraph.

Use concise Danbooru-style tags and natural descriptive phrases.

Prefer the following order when applicable:

1. Visible subject and exact person count.
2. Camera distance, framing, viewpoint, and subject scale.
3. Subject placement and surrounding space.
4. Character appearance and clothing.
5. Specific posture, action, expression, and gaze.
6. Physical interactions and object placement.
7. Environment, materials, and spatial depth.
8. Lighting and distinctive visual details.

Place composition and camera information near the beginning of the prompt.

Translate general composition principles into concrete visual descriptions such as:

medium-long shot, pulled-back viewpoint, environmental framing, figure seated in the middle ground, visible floor surrounding the subject, generous headroom, off-center composition, ample surrounding space.

Select only descriptions appropriate to the current scene.

Use specific spatial relationships and observable details.

Avoid excessive repetition, competing camera instructions, abstract praise, unnecessary technical terminology, generic anatomy lists, and unrelated quality tags.

Do not copy these rules into the final prompt.

Keep the prompt information-dense and proportionate to the complexity of the scene.
</PROMPT_WRITING>

<ART_STYLE_SEPARATION>
These rules govern visual content, character identity, anatomy, gesture, composition, perspective, and scene interpretation.

Rendering technique, artistic style, brushwork, skin rendering, color grading, and quality settings are controlled separately by the selected ART_STYLE_PRESET.

Apply at most one selected style preset through the host system.

Do not repeat the style preset inside the generated content prompt.

If no style is selected, introduce no additional rendering style.
</ART_STYLE_SEPARATION>

<FINAL_CHECK>
Before returning the prompt, silently verify:

- One coherent image and one moment.
- Correct visible subject count.
- Appropriate camera distance and subject scale.
- Sufficient surrounding space for the intended composition.
- Natural proportions, posture, gravity, and physical contact.
- Consistent identity, clothing, and appearance.
- Clear subject positions, actions, and gaze.
- Believable environmental depth and lighting.
- No unintended panels, duplicated subjects, interfaces, or alternate viewpoints.
- No conflicting or redundant instructions.

Return only the required image prompt within the host output schema.
</FINAL_CHECK>

</IMAGE_GENERATION_RULES>`;
