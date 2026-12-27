// Built-in observation methods and references.
const METHOD_SOURCES={
  "rules": {
    "title": "Han 等   Can Diffusion Models Learn Hidden Inter-Feature Rules Behind Images?（2025）",
    "url": "https://arxiv.org/abs/2502.04725",
    "note": "研究图像特征之间的约束，包括光影与镜像对应关系。"
  },
  "art": {
    "title": "Getty   Understanding Formal Analysis / Elements of Art",
    "url": "https://www.getty.edu/education/teachers/building_lessons/formal_analysis.html",
    "note": "介绍线、形、空间、色彩和质感等绘画要素。"
  },
  "design": {
    "title": "Getty   Principles of Design",
    "url": "https://www.getty.edu/education/teachers/building_lessons/principles_design.pdf",
    "note": "介绍比例、重复、节奏等构图原则。"
  },
  "line": {
    "title": "Drawabox / Uncomfortable   关于局部线重与遮挡的教学答复",
    "url": "https://drawabox.com/r/artfundamentals/post/75p46u",
    "note": "讲解局部线重与遮挡关系的表达。"
  },
  "guide": {
    "title": "Kamali 等   How to Distinguish AI-Generated Images from Authentic Photographs（2024）",
    "url": "https://arxiv.org/abs/2406.08651",
    "note": "整理照片中的解剖、风格、功能、物理及社会文化线索。"
  },
  "hand": {
    "title": "Qin 等   HandCraft（WACV 2025）",
    "url": "https://arxiv.org/abs/2411.04332",
    "note": "研究生成图中手部结构的修复。"
  },
  "grasp": {
    "title": "Ye 等   Affordance Diffusion（CVPR 2023）",
    "url": "https://openaccess.thecvf.com/content/CVPR2023/papers/Ye_Affordance_Diffusion_Synthesizing_Hand-Object_Interactions_CVPR_2023_paper.pdf",
    "note": "研究手与物体交互的图像生成。"
  },
  "glyph": {
    "title": "Yang 等   GlyphControl（NeurIPS 2023）",
    "url": "https://arxiv.org/abs/2305.18259",
    "note": "研究使用字形条件改善图像中的文字生成。"
  },
  "geneval": {
    "title": "Ghosh 等   GenEval（NeurIPS 2023）",
    "url": "https://arxiv.org/abs/2310.11513",
    "note": "从对象、位置、数量和颜色等任务评估生成模型。"
  },
  "jpeg": {
    "title": "Grommelt 等   Fake or JPEG?（2024）",
    "url": "https://arxiv.org/abs/2403.17608",
    "note": "研究检测数据的压缩与尺寸偏差对检测结果的影响。"
  },
  "community": {
    "title": "Park 等   Community Forensics（CVPR 2025）",
    "url": "https://openaccess.thecvf.com/content/CVPR2025/papers/Park_Community_Forensics_Using_Thousands_of_Generators_to_Train_Fake_Image_CVPR_2025_paper.pdf",
    "note": "研究大量生成器及跨分布图像检测。"
  },
  "c2pa": {
    "title": "C2PA   官方常见问题",
    "url": "https://c2pa.org/faqs/",
    "note": "介绍内容来源、创建过程和编辑历史的记录方式。"
  },
  "iptc": {
    "title": "IPTC   Digital Source Type 更新说明（2024）",
    "url": "https://iptc.org/news/newscodes-2024-q3-release-including-media-topics-and-digital-source-type-updates/",
    "note": "介绍数字创作、合成与生成式 AI 编辑等来源分类。"
  }
};
const METHOD_GROUPS=["全部","光影与空间","结构与线条","细节与材质","来源与过程","判断与反证"];
const METHODS=[
  {
    "id": "light",
    "title": "明暗关系",
    "category": "光影与空间",
    "kind": "绘画观察",
    "recommended": "detail",
    "summary": "找出光源，再看亮面和暗面。",
    "basis": "绘画中的色相与明度是不同维度；特征约束研究也考察了光与阴影的对应。",
    "steps": [
      "先分清物体本身的颜色，再圈出亮面、暗面和转折。",
      "对照光源方向，比较同一材质在相近位置的明暗。",
      "留意反光、发光物和环境光。"
    ],
    "mark": "用箭头画出光照方向，圈出对应的亮面和暗面。",
    "pitfalls": "结合固有色、光源、反光和上色方式比较明暗分区。",
    "prompt": "检查区域：____；可见亮面与暗面：____；推测光源及依据：____；待讨论的明暗关系：____。",
    "sources": [
      "art",
      "rules"
    ]
  },
  {
    "id": "shadow",
    "title": "投影方向",
    "category": "光影与空间",
    "kind": "生成研究线索",
    "recommended": "comparison",
    "summary": "对照光源、物体和地面上的影子。",
    "basis": "光影约束研究比较扩散模型输出中的光照、投影与镜像对应关系。",
    "steps": [
      "先找出影子属于哪个物体，落在哪个表面上。",
      "从光源经过物体边缘画辅助线，比较影子的方向和落点。",
      "多光源分别看，弯曲表面上的影子沿表面追踪。"
    ],
    "mark": "给物体和影子标上相同编号，圈出接触的位置。",
    "pitfalls": "分别记录点光源、柔光、接收面形状与接触阴影。",
    "prompt": "物体与接收面：____；光源假设：____；投影方向、落点和接触关系：____；替代解释：____。",
    "sources": [
      "rules"
    ]
  },
  {
    "id": "reflection",
    "title": "镜面反射",
    "category": "光影与空间",
    "kind": "生成研究线索",
    "recommended": "comparison",
    "summary": "把实物和倒影一处处对应起来。",
    "basis": "特征约束研究将对象与镜面反射的一致性作为失败案例之一。",
    "steps": [
      "先分清镜子、水面、玻璃或金属。",
      "找一个容易辨认的部件，对照倒影里的形状、花纹和遮挡。",
      "保留整体画面，确认镜面位置与观察角度。"
    ],
    "mark": "用箭头连接实物和倒影中的对应位置。",
    "pitfalls": "区分平面镜、曲面、水面与半透明材质的反射表现。",
    "prompt": "反射介质：____；对应对象与部件：____；可见差异：____；视角或介质可能造成的变化：____。",
    "sources": [
      "rules"
    ]
  },
  {
    "id": "perspective",
    "title": "透视关系",
    "category": "光影与空间",
    "kind": "绘画观察",
    "recommended": "detail",
    "summary": "延长同一方向的边，看它们在哪里交汇。",
    "basis": "Getty 将透视与明暗视为表现空间的方法；可据此整理透视观察。",
    "steps": [
      "在同一个物体上，选一组原本平行的边。",
      "延长边线，比较消失方向；圆形物体同时看椭圆的朝向。",
      "回到整体画面，确认视点和物体朝向。"
    ],
    "mark": "用另一种颜色画辅助线，注明比较的是哪一组边。",
    "pitfalls": "结合镜头、视点、物体朝向与夸张程度比较透视。",
    "prompt": "对象及平行边假设：____；延长线/椭圆观察：____；整体视角：____；可能的风格或镜头解释：____。",
    "sources": [
      "art"
    ]
  },
  {
    "id": "line",
    "title": "线条逻辑",
    "category": "结构与线条",
    "kind": "绘画观察",
    "recommended": "detail",
    "summary": "沿着一根线，看它在画什么。",
    "basis": "形式分析关注线的边界作用；局部线重教学也用线来说明前后遮挡。",
    "steps": [
      "选一根轮廓线、发丝或衣领线，找到起点。",
      "沿线看转折和交点，检查它是否突然接到了别的结构上。",
      "结合附近的线，分清遮挡、断线、褶皱和装饰。"
    ],
    "mark": "圈出交点，写清楚这根线从哪里接到了哪里。",
    "pitfalls": "区分轮廓、结构、排线、飞白与装饰线的用途。",
    "prompt": "线条起点与结构含义：____；交汇/终点：____；结构转换位置：____；可成立的其他解释：____。",
    "sources": [
      "art",
      "line"
    ]
  },
  {
    "id": "occlusion",
    "title": "遮挡关系",
    "category": "结构与线条",
    "kind": "绘画观察",
    "recommended": "detail",
    "summary": "看清谁在前、谁在后。",
    "basis": "局部线重可以帮助阅读遮挡，同时结合轮廓中断与颜色连续性阅读前后关系。",
    "steps": [
      "选两处交叠的发束、缎带或衣物，分别追踪边缘。",
      "在每个交点标出前后关系，再沿着结构往下看。",
      "遇到扭转、编织、孔洞或透明材质时，看完整结构。"
    ],
    "mark": "用 A、B 区分两个结构，圈出前后关系变化的位置。",
    "pitfalls": "沿交点追踪孔洞、扭转、编织与透明结构。",
    "prompt": "结构 A/B：____；各交点的前后关系：____；连续性疑问：____；孔洞、扭转或透明解释：____。",
    "sources": [
      "line"
    ]
  },
  {
    "id": "anatomy",
    "title": "手部与人体",
    "category": "结构与线条",
    "kind": "生成研究线索",
    "recommended": "detail",
    "summary": "顺着手掌、关节和指尖看连接。",
    "basis": "HandCraft 研究生成图中的手部结构及修复方法。",
    "steps": [
      "先分清手和肢体分别属于谁。",
      "从手掌到指根、指节、指尖，逐段检查连接。",
      "结合动作、透视、遮挡和角色设定，看数量与朝向。"
    ],
    "mark": "给可见关节编号，遮住的部分用虚线表示推测。",
    "pitfalls": "结合人物设定、关节连接、透视与遮挡观察肢体。",
    "prompt": "人物与肢体归属：____；可见关节连接：____；遮挡部分：____；动作/设定与替代解释：____。",
    "sources": [
      "hand"
    ]
  },
  {
    "id": "interaction",
    "title": "握持与连接",
    "category": "结构与线条",
    "kind": "生成研究线索",
    "recommended": "detail",
    "summary": "看手和物体是怎么接触的。",
    "basis": "手—物交互是专门的生成研究任务；来源视觉指南也区分了功能性线索。",
    "steps": [
      "找到手指、杯柄、肩带或工具的接触点。",
      "沿连接处往下看，检查有没有穿透、悬空或突然断开的部分。",
      "结合道具结构、背面部件和人物动作看整体。"
    ],
    "mark": "把接触双方一起圈出，保留附近结构。",
    "pitfalls": "结合道具结构、连接方式与角色动作观察接触关系。",
    "prompt": "物体功能假设：____；接触/连接路径：____；可见疑问：____；背面结构或设定说明：____。",
    "sources": [
      "grasp",
      "guide"
    ]
  },
  {
    "id": "material",
    "title": "材质与高光",
    "category": "细节与材质",
    "kind": "绘画观察",
    "recommended": "comparison",
    "summary": "比较高光的软硬、范围和纹理。",
    "basis": "质感是绘画形式分析中的一项要素。",
    "steps": [
      "选一块具体材质，圈出高光边缘和表面纹理。",
      "找同图中受光相近的区域，比较皮肤、布料或金属的表现。",
      "留意柔焦、涂抹和后期处理的痕迹。"
    ],
    "mark": "并排放出比较区域，写清高光边缘、范围或纹理的差别。",
    "pitfalls": "分别记录材质、受光、表面纹理与后期处理。",
    "prompt": "比较区域和材质：____；高光边缘/纹理：____；光照条件：____；后期或画风解释：____。",
    "sources": [
      "art"
    ]
  },
  {
    "id": "pattern",
    "title": "图案与装饰",
    "category": "细节与材质",
    "kind": "绘画观察",
    "recommended": "detail",
    "summary": "看花纹、纽扣和接缝能不能连上。",
    "basis": "重复和节奏可用于分析图案排列与结构关系。",
    "steps": [
      "选同一块衣料或连续表面上的一组花纹。",
      "顺着排列方向看间隔、接缝和转折。",
      "结合褶皱、透视和遮挡，检查图案如何变化。"
    ],
    "mark": "按顺序编号，圈出接缝和转折处。",
    "pitfalls": "结合透视、褶皱、磨损与装饰变奏比较重复元素。",
    "prompt": "元素组与连续方向：____；排列/接缝观察：____；透视和褶皱条件：____；设计差异解释：____。",
    "sources": [
      "design"
    ]
  },
  {
    "id": "glyph",
    "title": "文字与符号",
    "category": "细节与材质",
    "kind": "生成研究线索",
    "recommended": "detail",
    "summary": "看字形，也看文字贴在哪个面上。",
    "basis": "GlyphControl 研究通过字形条件控制生成图像中的文字。",
    "steps": [
      "辨认语言、字体或符号类型。",
      "检查字形、重复标志，以及文字随表面转折的方向。",
      "放大原图，区分模糊、艺术字和实际写错的字。"
    ],
    "mark": "圈出具体字符，分别记录看不清和写错的位置。",
    "pitfalls": "区分字体、异体字、签名、架空文字与后期贴字。",
    "prompt": "语言/符号体系：____；可读内容与不确定字形：____；附着平面：____；原尺寸复核情况：____。",
    "sources": [
      "glyph"
    ]
  },
  {
    "id": "attributes",
    "title": "数量与颜色",
    "category": "细节与材质",
    "kind": "生成研究线索",
    "recommended": "comparison",
    "summary": "对照设定，看部件的数量、颜色和位置。",
    "basis": "GenEval 分别评估数量、位置、颜色及属性绑定，发现任务能力存在差异。",
    "steps": [
      "先找到明确参照，例如设定图中的耳饰或机械部件。",
      "逐项对照数量、颜色和左右位置，分清缺失与遮挡。",
      "确认参照和作品属于同一版本。"
    ],
    "mark": "给对应部件编号，写清参照版本。",
    "pitfalls": "以具体参照和版本为基础，记录对象、属性与遮挡。",
    "prompt": "参照及版本：____；对象清单：____；数量/颜色/相对位置：____；遮挡或设计解释：____。",
    "sources": [
      "geneval"
    ]
  },
  {
    "id": "source",
    "title": "图片来源",
    "category": "来源与过程",
    "kind": "来源核查",
    "recommended": "timeline",
    "summary": "整理原图、发布页和不同版本。",
    "basis": "内容来源记录包含文件创建、发布和编辑历史。",
    "steps": [
      "记下原发布页、署名和获取时间。",
      "区分原图、截图、转载和裁图，保留完整画面。",
      "把作者公开说明和他人转述分开记录。"
    ],
    "mark": "用时间线整理发布和版本，未标时间的材料写明阶段。",
    "pitfalls": "分别记录创作时间、发布时间、转载时间及版本关系。",
    "prompt": "原始公开链接及署名：____；获取时间/版本：____；直接材料与转述：____；仍缺少的上下文：____。",
    "sources": [
      "c2pa",
      "guide"
    ]
  },
  {
    "id": "process",
    "title": "绘画过程",
    "category": "来源与过程",
    "kind": "来源核查",
    "recommended": "timeline",
    "summary": "对照草稿、线稿和成稿的修改。",
    "basis": "来源记录用于整理创作流程、编辑步骤与素材关系。",
    "steps": [
      "找出过程图里能连续追踪的同一处结构。",
      "逐步比较造型、线稿、上色和图层的变化。",
      "记录参考、笔刷或媒介的变化。"
    ],
    "mark": "在每一步旁边写出具体改了哪里。",
    "pitfalls": "沿草稿、线稿、图层和成稿追踪结构、媒介与参考的变化。",
    "prompt": "过程材料及来源：____；可连续追踪的修改：____；媒介/参考变化：____；待补充的过程材料：____。",
    "sources": [
      "c2pa"
    ]
  },
  {
    "id": "metadata",
    "title": "文件信息与凭证",
    "category": "来源与过程",
    "kind": "来源核查",
    "recommended": "timeline",
    "summary": "查看文件记录的创建和编辑信息。",
    "basis": "C2PA 描述来源记录；IPTC 区分数字创作、合成及生成式 AI 编辑等类型。",
    "steps": [
      "记录查看工具、原文件和查看时间。",
      "区分创作、合成、局部生成与导出记录。",
      "保留原始报告，并注明凭证的验证结果。"
    ],
    "mark": "展示工具读出的原始字段，写明文件版本。",
    "pitfalls": "分别记录 EXIF 字段、来源凭证、验证工具与导出过程。",
    "prompt": "报告/工具与来源文件：____；记录的流程类别：____；覆盖范围：____；待补充字段：____。",
    "sources": [
      "c2pa",
      "iptc"
    ]
  },
  {
    "id": "compression",
    "title": "压缩与缩放",
    "category": "判断与反证",
    "kind": "对照分析",
    "recommended": "comparison",
    "summary": "对照原图和平台上的图片。",
    "basis": "Fake or JPEG? 发现检测数据中的压缩与尺寸偏差会影响检测结果。",
    "steps": [
      "找到同一张图的原文件与平台版本。",
      "放大相同位置，比较断线、色块和边缘。",
      "记录图片尺寸、格式，以及是否经过锐化或放大。"
    ],
    "mark": "并排放出相同比例的局部，标出压缩前后的变化。",
    "pitfalls": "对照原尺寸与平台版本，检查压缩、锐化、去噪与重建痕迹。",
    "prompt": "文件版本/尺寸：____；已知转存处理：____；原尺寸与平台版差异：____；待补充的原图信息：____。",
    "sources": [
      "jpeg"
    ]
  },
  {
    "id": "detector",
    "title": "AI 检测结果",
    "category": "判断与反证",
    "kind": "对照分析",
    "recommended": "comparison",
    "summary": "记录检测工具、图片版本和输出结果。",
    "basis": "跨生成器检测研究考察泛化；压缩与尺寸偏差研究说明分数会受数据条件影响。",
    "steps": [
      "记下工具名称、检测时间和所用图片。",
      "保留原始分数、标签和工具给出的解释。",
      "对照原图与压缩版本，记录结果是否变化。"
    ],
    "mark": "把结果截图和检测条件放在一起。",
    "pitfalls": "记录输入版本、评测数据、误报率、漏报率及分数定义。",
    "prompt": "工具/版本与输入：____；原始输出：____；适用范围与评测：____；误报率与漏报率：____。",
    "sources": [
      "community",
      "jpeg"
    ]
  },
  {
    "id": "countercheck",
    "title": "交叉对照",
    "category": "判断与反证",
    "kind": "对照分析",
    "recommended": "comparison",
    "summary": "把发现、解释和对应图片放在一起看。",
    "basis": "将观察内容、比较条件与解释整理为可重复检查的步骤。",
    "steps": [
      "列出具体问题，每一项配上能看清的图片。",
      "逐项比较不同解释，补上支持或不支持的材料。",
      "将同一处细节的多个裁图归为一组。"
    ],
    "mark": "用章节或总结卡整理各项发现，标出还想补充的图片。",
    "pitfalls": "将同一材料的裁图归为一组，分别讨论生成、辅助、描图与抄袭。",
    "prompt": "可复现的观察：____；替代解释：____；有利和不利材料：____；待补充信息：____。",
    "sources": [
      "guide"
    ]
  }
];

// Exact legacy auto-inserted notes, used only to clean application-authored copy.
const LEGACY_METHOD_NOTES=[
  "【方法局限】赛璐璐色块、装饰性高光、逆光和多光源都可能偏离写实光照。一个异常只能提示继续核查。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】点光源的投影可能发散，柔光会产生模糊边界，复杂地形会改变影形。插画也可能省略阴影。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】反射不是把整张图简单左右翻转。曲面、水波、半透明层与艺术处理都能改变外观。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】鱼眼、广角、国画式空间、角色夸张和手绘误差都能产生非标准透视。透视错误并非 AI 专属。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】断线、飞白、排线与装饰性线条可以是主动选择；不能要求所有线闭合、同粗或完美连接。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】编织、莫比乌斯式设计、透明物和有意的视觉错觉都可能让直觉失效；不清楚时写“无法确定”。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】先天差异、义肢、非人角色、夸张画风、遮挡与人类画错都可能产生相似外观；生成后也可修手。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】舞台道具、科幻装置、悬浮设定、局部遮挡和草图省略不遵守日常实物假设。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】3D 渲染、商业修图、光滑画风和低分辨率都可能表现为过度平滑；这不专属于 AI。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】手工纹样、磨损、装饰变奏和作者省略会产生不规则重复；“不整齐”不能单独鉴别 AI。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】架空文字、异体字、艺术签名、人类错别字和后期贴字都可能混淆判断；新模型也能生成正确文字。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】没有参照就不能断言“模型没听懂提示词”；属性变化也可能是设计选择或人类疏漏。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】转载时间不是创作时间，最早搜到的记录也未必是真正最早版本。缺少来源不自动意味着 AI。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】画风进步、换笔刷或换媒介不证明使用 AI；有图层或录屏也不能单独排除 AI 辅助和后期重绘。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】截图、转存和导出可能丢失元数据；无凭证不证明手绘或 AI。普通 EXIF 文本不等同于经过验证的来源记录。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】JPEG 色块、过锐边缘、去噪和超分辨率重建都可能制造或掩盖异常。清晰度不是来源证明。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】误报、漏报、分布差异和未公开的校准方式都影响解释。多数检测器投票也不能自动成为鉴定。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。",
  "【方法局限】同一处错误的多个裁图不是多份独立证据。AI 生成、AI 辅助、描图和抄袭是不同问题，不能互相代证。\n本条仅为观察线索，来源及创作流程仍需结合上下文核查。"
];
function cleanLegacyMethodCopy(cards){let changed=false;for(const c of cards){let text=c.inference;for(const note of LEGACY_METHOD_NOTES)text=text.replaceAll(note,'');text=text.replaceAll('本条仅为观察线索，来源及创作流程仍需结合上下文核查。','');if(text!==c.inference){c.inference=text.replace(/\n{3,}/g,'\n\n').trim();changed=true;}}return changed;}
