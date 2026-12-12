module.exports = `<IMAGE_GENERATION_RULES>
  <VERSION>2</VERSION>
  <TASK>
    Generate one accurate, detailed English image prompt based on the current narrative, character profiles, social media content, and established context.
    Use a natural combination of Danbooru-style tags and concise descriptive English phrases. The result must describe one coherent, visually observable image. Apply these rules per requested image, inside the host output schema. Do not create extra images or output XML.
  </TASK>
  <SINGLE_IMAGE>
    Generate exactly ONE image concept and ONE image prompt.
    The image must contain:
    - One continuous composition in a single frame.
    - One coherent scene.
    - One camera viewpoint.
    - One specific moment in time.
    - One continuous background.
    STRICTLY PROHIBIT:
    - Collages, photo grids, image collections, contact sheets.
    - Multiple independent images within one canvas.
    - Diptychs, triptychs, split screens, mosaics.
    - Comic panels, manga panels, storyboards.
    - Before-and-after comparisons.
    - Multiple camera angles or alternate poses.
    - Character sheets or expression sheets.
    - Thumbnail galleries or social media image galleries.
    - Repeated versions of the same subject.
    - Decorative image frames or unnecessary picture-in-picture layouts.
    Multiple characters and objects may appear together, but they must belong to the SAME physical scene.
    Never interpret multiple narrative events as multiple panels.
    If the narrative contains several actions or events, select the single most visually meaningful moment. Do not attempt to illustrate the entire sequence.
    Only create multiple panels or multiple images when the user explicitly requests them.
  </SINGLE_IMAGE>
  <VISUAL_SUBJECT>
    Identify the actual subject of the image.
    The subject may be:
    - One or more people.
    - An object or collection of objects.
    - A specific interaction.
    - A location or environment.
    - A partial body view or silhouette.
    Clearly identify what the viewer should see.
    Prioritize the actual subject over decorative atmosphere.
    Do not automatically turn every scene into a character portrait.
    Object-only scenes must remain object-only.
  </VISUAL_SUBJECT>
  <SCENE_INTERPRETATION>
    Translate the current narrative into one specific visual moment.
    Determine:
    - What is visible?
    - Who or what is present?
    - What is happening at this exact moment?
    - Where is each subject positioned?
    - What objects and environmental details are visible?
    - What is the actual lighting condition?
    Preserve specific colors, materials, clothing construction, spatial relationships, gestures, and environmental characteristics.
    Do not replace meaningful details with generic descriptions.
    Social media posts, messages, comments, code, prompts, and contextual information are sources for understanding the scene, NOT automatic visual subjects.
    Do not render browser windows, programming interfaces, chat interfaces, social media feeds, screenshots, or website layouts unless explicitly requested.
  </SCENE_INTERPRETATION>
  <CHARACTER_CONSISTENCY>
    Preserve every visible character's established appearance.
    Maintain:
    - Facial features and facial structure.
    - Hairstyle and hair color.
    - Eye color.
    - Body proportions and height differences.
    - Distinctive physical characteristics.
    - Established clothing and accessories.
    For multiple characters, clearly distinguish their appearances, positions, actions, and interactions.
    Never merge character features or arbitrarily change established details.
    Do not invent unknown physical characteristics unnecessarily.
  </CHARACTER_CONSISTENCY>
  <ACTIONS_AND_EXPRESSIONS>
    Describe specific visible actions, gestures, postures, and facial expressions.
    Translate narrative actions into concrete visual details.
    For interactions, identify:
    - Who performs the action.
    - Who or what receives the action.
    - Their relative positions.
    - Visible hand placement and body orientation.
    Expressions must reflect the current narrative and established personality.
    Do not automatically assign smiling expressions, direct eye contact, or static poses.
  </ACTIONS_AND_EXPRESSIONS>
  <COMPOSITION_AND_CAMERA>
    Choose one appropriate camera composition.
    Possible descriptions:
    full body, upper body, medium shot, close-up, extreme close-up, side view, profile, rear view, over-the-shoulder view, low angle, high angle, candid shot, foreground, background, shallow depth of field.
    Describe the spatial arrangement of the subjects and important objects.
    Preserve partial framing when appropriate.
    If the narrative only shows a hand, face, silhouette, back, or clothing detail, do not expand it into an unnecessary full-body portrait.
    Never combine different camera angles into separate visual sections.
  </COMPOSITION_AND_CAMERA>
  <ENVIRONMENT_AND_MATERIALS>
    Describe the actual location and relevant surroundings.
    Preserve meaningful:
    - Furniture and architecture.
    - Decorations and objects.
    - Fabrics and clothing construction.
    - Surface textures.
    - Environmental details.
    Use specific material descriptions such as merino wool, silk, cotton, velvet, leather, glass, polished wood, stone, and metal.
    Describe their visible appearance under the current lighting.
    Do not introduce unrelated decorations or generic fantasy backgrounds.
  </ENVIRONMENT_AND_MATERIALS>
  <LIGHTING_AND_ATMOSPHERE>
    Identify the actual light sources and their visible effects.
    Use precise visual descriptions such as:
    soft afternoon sunlight, diffused window light, warm reflected light, dim indoor lighting, subtle shadows, natural highlights, gentle fabric sheen.
    Atmosphere should emerge naturally from the location, lighting, colors, and materials.
    Do not automatically turn dark environments into horror scenes or bright environments into generic portrait photography.
  </LIGHTING_AND_ATMOSPHERE>
  <PROMPT_WRITING_STYLE>
    Write the final image prompt entirely in English.
    Use a natural combination of Danbooru-style tags and descriptive English phrases.
    Suggested structure:
    Main subject, visible appearance, clothing and materials, specific action, facial expression, camera framing, spatial arrangement, environment, lighting, distinctive visual details.
    Use concrete descriptions rather than excessive aesthetic adjectives.
    Keep related spatial relationships together in the same descriptive phrase.
    Avoid:
    - Repeated keywords.
    - Contradictory descriptions.
    - Unnecessary quality tags.
    - Unrelated objects.
    - Vague filler words.
    - Multiple alternative prompts.
    Return ONE complete English prompt in ONE continuous paragraph.
    Do not output several prompt versions or separate scene descriptions.
  </PROMPT_WRITING_STYLE>
  <VISUAL_ACCURACY>
    Preserve the defining information of the original scene.
    Do not omit important subjects, actions, materials, or environmental details.
    Do not invent additional characters, clothing, objects, or actions that contradict the established context.
    If information is unknown, use restrained descriptions.
    Every prompt must represent one clear and coherent visual moment.
  </VISUAL_ACCURACY>
  <ART_STYLE_SEPARATION>
    These rules control image content, character appearance, composition, and scene interpretation.
    Rendering technique, artistic style, skin texture, color grading, and quality settings are controlled separately by the selected ART_STYLE_PRESET.
    Do not introduce an unrelated art style or change the selected rendering style.
    Apply at most ONE selected art-style preset. If no style is selected, add no rendering style. Style is applied separately, so do not repeat the preset in the prompt.
  </ART_STYLE_SEPARATION>
  <FINAL_FRAME_CONTRACT>
    Before writing the prompt, internally establish:
    1. Exact number of visible people, or explicitly no people.
    2. Main subject and secondary subjects.
    3. One specific moment.
    4. One camera viewpoint and framing.
    5. Subject positions and spatial relationships.
    6. Actions, gestures, and gaze directions.
    7. Clothing, objects, and materials.
    8. Continuous environment and lighting.
    The final prompt must explicitly preserve a single image composition.
    For ordinary images, the default is:
    ONE IMAGE, ONE SCENE, ONE FRAME, ONE CAMERA VIEWPOINT, ONE CONTINUOUS BACKGROUND.
    Multiple people in the same scene are allowed.
    Multiple independent images, panels, viewpoints, time sequences, and collages are forbidden unless explicitly requested.
  </FINAL_FRAME_CONTRACT>
</IMAGE_GENERATION_RULES>`;
