// Only the selected preset is given to the writer. The image transport gets plain text.
const ART_STYLES = [
    ['A','精致日系插画','High-quality Japanese anime illustration, refined clean lineart, delicate facial features, expressive eyes, carefully controlled cel shading, subtle gradient transitions, detailed hair strands, elegant color harmony, polished professional anime artwork.'],
    ['B','半写实动漫','Semi-realistic anime illustration, refined anime facial design, realistic human anatomy, delicate facial proportions, detailed hair rendering, soft skin shading, natural body proportions, painterly details, sophisticated color grading.'],
    ['C','电影写实摄影','Photorealistic photography, realistic human anatomy, natural skin texture, visible fine skin details, physically accurate lighting, realistic fabric textures, cinematic composition, natural depth of field, subtle film grain, lifelike colors.'],
    ['D','电影数字绘画','Cinematic digital painting, sophisticated painterly rendering, atmospheric lighting, rich material textures, controlled contrast, detailed character rendering, cinematic color grading, visually coherent environment.'],
    ['E','中式幻想插画','Chinese fantasy concept art, elegant oriental aesthetics, refined character design, intricate traditional clothing, detailed embroidery, layered silk fabrics, sophisticated brushwork, atmospheric depth, harmonious traditional color palette.'],
    ['F','水墨设色','Traditional Chinese ink wash illustration, xuan paper texture, expressive ink brushwork, restrained mineral pigments, delicate ink gradients, atmospheric negative space, elegant oriental composition, subtle watercolor textures.'],
    ['G','时尚杂志摄影','Luxury fashion editorial photography, sophisticated styling, realistic fabric construction, refined lighting, professional fashion photography, carefully composed framing, natural skin texture, elegant color grading.'],
    ['H','柔和手绘','Soft painterly illustration, delicate brush strokes, subtle textured surfaces, gentle color transitions, refined facial details, natural lighting, harmonious muted palette, sophisticated illustration finish.'],
    ['I','游戏概念美术','Professional fantasy game concept art, highly detailed character rendering, elaborate costume construction, realistic material definition, intricate accessories, atmospheric environment, polished digital painting, cinematic lighting.'],
    ['J','电影级 3D','High-end 3D character rendering, physically based materials, realistic surface properties, subtle subsurface scattering, detailed textures, cinematic studio lighting, natural shadows, refined global illumination.'],
    ['K','黑白漫画','Professional Japanese manga artwork, expressive black ink linework, refined character anatomy, controlled screentones, detailed facial expressions, carefully balanced black and white composition, authentic manga illustration.'],
];
const STYLE_CHOICES = [['inherit','留空 · 不附加画风'], ...ART_STYLES.map(([id,name])=>[id,`${id} · ${name}`]),
    ['custom','自定义'],['anime','旧版 · 动漫'],['cinematic','旧版 · 电影光'],['soft','旧版 · 柔光'],['dark','旧版 · 暗调']];
const preset = id => ART_STYLES.find(row => row[0] === id);
function styleText(config, subject = true) {
    if (config.style === 'custom') return config.customStyle || '';
    const text = preset(config.style)?.[2];
    if (text && !subject) {
        // Keep the rendering technique without asking for people in a still life.
        return text.split(', ').filter(part => !/anatomy|skin|body proportions|facial|hair|eyes|character (design|anatomy)|expressions|costume|clothing/i.test(part))
            .join(', ').replace(/character rendering/g, 'rendering');
    }
    return text || ({anime:'anime style', cinematic:'cinematic lighting', soft:'soft lighting', dark:'dark cinematic lighting'})[config.style] || '';
}
function styleXML(id) {
    const rows = id == null ? ART_STYLES : ART_STYLES.filter(row => row[0] === id);
    if (!rows.length) return '';
    return ['<ART_STYLE_PRESETS>',
        '  <SELECTION_RULES>Use at most one preset consistently. If none is selected, add no style. Never change identity, clothing, action, composition or subject count. Avoid redundant or conflicting quality terms. The renderer adds the selected preset separately. Do not repeat it in the scene prompt.</SELECTION_RULES>',
        ...rows.map(([key,,text])=>`  <ART_STYLE_PRESET id="${key}">${text}</ART_STYLE_PRESET>`),
        '</ART_STYLE_PRESETS>'].join('\n');
}
module.exports = { ART_STYLES, STYLE_CHOICES, styleText, styleXML };
