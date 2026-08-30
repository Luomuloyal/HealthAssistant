// API服务文件，封装后端接口调用

// 后端服务器配置
const API_BASE_URL = 'http://localhost:5000'

// 配置：是否使用后端服务器
// 设置为 true：尝试连接后端服务器，失败时使用模拟数据
// 设置为 false：直接使用模拟数据，不尝试连接后端
const USE_BACKEND_SERVER = true

// JSON数据库配置
// 注意：现在使用内嵌数据，不再需要JSON文件

// 服务器状态缓存（避免重复检查）
let serverAvailableCache = null
let lastCheckTime = 0
const CACHE_DURATION = 60000 // 缓存1分钟

// JSON数据库缓存
let jsonDatabaseCache = null
let jsonDatabaseLoaded = false
let healthDatabaseCache = null
let healthDatabaseLoaded = false

// 导入内置药品数据库
import { medicineDatabase } from '../utils/medicine_data.js'
import { healthDatabase } from '../utils/health_data.js'

// 模拟药品数据库（备用数据，当后端不可用时使用）
const mockDrugDatabase = [
  {
    name: '阿莫西林胶囊',
    manufacturer: '云南白药集团',
    usage: '一次1粒，一日3次，饭后服用',
    warning: '青霉素过敏者禁用',
    expiry_date: '2026-12-01',
    composition: '阿莫西林',
    indications: '用于敏感菌所致的呼吸道感染、泌尿生殖道感染、皮肤软组织感染等',
    adverse_reactions: '恶心、呕吐、腹泻、皮疹等',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用可提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女暂停哺乳'
  },
  {
    name: '布洛芬缓释胶囊',
    manufacturer: '中美天津史克制药有限公司',
    usage: '一次1粒，一日2次，饭后服用',
    warning: '孕妇及哺乳期妇女慎用',
    expiry_date: '2027-03-15',
    composition: '布洛芬',
    indications: '用于缓解轻至中度疼痛如头痛、关节痛、偏头痛、牙痛、肌肉痛、神经痛、痛经。也用于普通感冒或流行性感冒引起的发热',
    adverse_reactions: '少数病人可出现恶心、呕吐、胃烧灼感或轻度消化不良、胃肠道溃疡及出血、头晕、耳鸣等',
    contraindications: '对本品及其他非甾体抗炎药过敏者禁用，孕妇及哺乳期妇女禁用',
    drug_interactions: '与阿司匹林或其他水杨酸类药物同用时，药效不增强，而胃肠道不良反应及出血倾向发生率增高',
    special_populations: '孕妇禁用，哺乳期妇女慎用，儿童慎用'
  },
  {
    name: '感冒灵颗粒',
    manufacturer: '华润三九医药股份有限公司',
    usage: '一次1袋，一日3次，开水冲服',
    warning: '服药期间忌烟酒及辛辣生冷食物',
    expiry_date: '2026-08-20',
    composition: '三叉苦、金盏银盘、野菊花、岗梅、咖啡因、对乙酰氨基酚、马来酸氯苯那敏、薄荷油',
    indications: '解热镇痛。用于感冒引起的头痛，发热，鼻塞，流涕，咽痛',
    adverse_reactions: '偶见皮疹、荨麻疹、药热及粒细胞减少；可见困倦、嗜睡、口渴、虚弱感；长期大量用药会导致肝肾功能异常',
    contraindications: '严重肝肾功能不全者禁用',
    drug_interactions: '与酒类、镇静类药物同用可增加嗜睡',
    special_populations: '孕妇慎用，儿童、老年患者应在医师指导下使用'
  },
  {
    name: '维生素C片',
    manufacturer: '汤臣倍健股份有限公司',
    usage: '一次1片，一日1次',
    warning: '不宜超过推荐量',
    expiry_date: '2027-01-10',
    composition: '维生素C',
    indications: '用于预防坏血病，也可用于各种急慢性传染疾病及紫癜等的辅助治疗',
    adverse_reactions: '长期服用每日2～3克可引起停药后坏血病，故宜逐渐减量停药。长期应用大量维生素C可引起尿酸盐、半胱氨酸盐或草酸盐结石',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与磺胺类药物合用可促进磺胺类药物在肾脏形成结晶',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '复方甘草片',
    manufacturer: '北京同仁堂股份有限公司',
    usage: '一次2片，一日3次',
    warning: '运动员慎用',
    expiry_date: '2026-11-30',
    composition: '甘草流浸膏、阿片粉、樟脑、八角茴香油、苯甲酸钠',
    indications: '用于镇咳祛痰',
    adverse_reactions: '有轻微的恶心、呕吐反应',
    contraindications: '对本品成分过敏者禁用，孕妇及哺乳期妇女禁用',
    drug_interactions: '服用本品时注意避免同时服用强力镇咳药',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童慎用'
  },
  {
    name: '头孢拉定胶囊',
    manufacturer: '哈药集团制药总厂',
    usage: '一次2粒，一日4次，空腹服用',
    warning: '对头孢类抗生素过敏者禁用',
    expiry_date: '2027-05-20',
    composition: '头孢拉定',
    indications: '适用于敏感菌所致的急性咽炎、扁桃体炎、中耳炎、支气管炎和肺炎等呼吸道感染、泌尿生殖道感染及皮肤软组织感染等',
    adverse_reactions: '恶心、呕吐、腹泻、上腹部不适等胃肠道反应较为常见，药疹发生率约1%～3%，伪膜性肠炎、嗜酸粒细胞增多、直接Coombs试验阳性反应、周围血象白细胞及中性粒细胞减少等见于个别患者',
    contraindications: '对头孢菌素过敏者及有青霉素过敏性休克或即刻反应史者禁用',
    drug_interactions: '与丙磺舒合用可提高本品的血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童按体重给药'
  },
  {
    name: '诺氟沙星胶囊',
    manufacturer: '广州白云山医药集团',
    usage: '一次2粒，一日3次，饭后服用',
    warning: '18岁以下未成年人禁用',
    expiry_date: '2026-09-15',
    composition: '诺氟沙星',
    indications: '用于敏感菌所致的尿路感染、淋病、前列腺炎、肠道感染和伤寒及其他沙门菌感染',
    adverse_reactions: '胃肠道反应较为常见，可表现为腹部不适或疼痛、腹泻、恶心或呕吐；中枢神经系统反应可有头昏、头痛、嗜睡或失眠；过敏反应皮疹、皮肤瘙痒，偶可发生渗出性多性红斑及血管神经性水肿',
    contraindications: '对本品及氟喹诺酮类药过敏的患者禁用',
    drug_interactions: '尿碱化剂可减低本品在尿中的溶解度，导致结晶尿和肾毒性',
    special_populations: '18岁以下患者禁用，孕妇禁用，哺乳期妇女禁用'
  },
  {
    name: '奥司他韦胶囊',
    manufacturer: '罗氏制药有限公司',
    usage: '一次75mg，一日2次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-12-01',
    composition: '磷酸奥司他韦',
    indications: '用于成人和1岁及1岁以上儿童的甲型和乙型流感治疗',
    adverse_reactions: '恶心、呕吐、腹泻等',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与疫苗合用可能降低疫苗效果',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑肠溶胶囊',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次1粒，一日1次，晨起空腹服用',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2027-02-28',
    composition: '奥美拉唑',
    indications: '适用于胃溃疡、十二指肠溃疡、应激性溃疡、反流性食管炎和卓-艾综合征（胃泌素瘤）',
    adverse_reactions: '本品耐受性较好，不良反应可能包括：头痛、腹泻、恶心、呕吐、便秘、腹痛及腹胀；偶见头晕、嗜睡、乏力、睡眠紊乱、感觉异常、皮疹、瘙痒、荨麻疹、肝功能试验异常等',
    contraindications: '对本品过敏者、严重肾功能不全者及婴幼儿禁用',
    drug_interactions: '本品可延缓经肝脏代谢药物在体内的消除，如安定、苯妥英钠、华法林、硝苯地平',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童禁用'
  },
  {
    name: '蒙脱石散',
    manufacturer: '博福-益普生制药有限公司',
    usage: '一次1袋，一日3次，温水冲服',
    warning: '如出现便秘，可减少剂量',
    expiry_date: '2027-06-10',
    composition: '蒙脱石',
    indications: '用于成人及儿童急、慢性腹泻',
    adverse_reactions: '极少数患者可能出现轻微便秘，减量后可继续服用',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '如需服用其他药物，建议与本品间隔一段时间',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '氯雷他定片',
    manufacturer: '上海先灵葆雅制药有限公司',
    usage: '一次1片，一日1次',
    warning: '严重肝肾功能不全者慎用',
    expiry_date: '2026-12-25',
    composition: '氯雷他定',
    indications: '用于缓解过敏性鼻炎的有关症状，如喷嚏、流涕、鼻痒、鼻塞以及眼部痒及烧灼感。口服药物后，鼻和眼部症状及体征得以迅速缓解。亦适用于缓解慢性荨麻疹、瘙痒性皮肤病及其他过敏性皮肤病的症状及体征',
    adverse_reactions: '在每天10mg的推荐剂量下，本品未见明显的镇静作用。常见不良反应有乏力、头痛、嗜睡、口干、胃肠道不适包括恶心、胃炎以及皮疹等',
    contraindications: '对本品过敏者或特异体质的患者禁用',
    drug_interactions: '同时服用酮康唑、大环内酯类抗生素、西咪替丁、茶碱等药物，会提高氯雷他定在血浆中的浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用，2岁以下儿童慎用'
  },
  {
    name: '阿托伐他汀钙片',
    manufacturer: '辉瑞制药有限公司',
    usage: '一次1片，一日1次，晚餐时服用',
    warning: '活动性肝病患者禁用',
    expiry_date: '2027-04-05',
    composition: '阿托伐他汀钙',
    indications: '原发性高胆固醇血症患者，包括家族性高胆固醇血症（杂合子型）或混合性高脂血症（相当于Fredrickson分类法的IIa和IIb型）患者',
    adverse_reactions: '常见不良反应为胃肠道不适，其他还包括头痛、头晕、皮疹、视觉模糊、味觉障碍等',
    contraindications: '对本品所含任何成分过敏者、活动性肝病患者、不明原因血清转氨酶持续升高者、妊娠及哺乳期妇女禁用',
    drug_interactions: '与红霉素、克拉霉素、伊曲康唑、酮康唑等合用可增加肌病发生的危险',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '二甲双胍片',
    manufacturer: '中美上海施贵宝制药有限公司',
    usage: '一次1片，一日3次，餐中服用',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2027-01-20',
    composition: '盐酸二甲双胍',
    indications: '用于单纯饮食控制不满意的2型糖尿病患者，尤其是肥胖和伴高胰岛素血症者，用本药不但有降血糖作用，还有减轻体重和高胰岛素血症的效果',
    adverse_reactions: '常见恶心、呕吐、腹泻、口中有金属味；有时有乏力、疲倦、头晕、皮疹；乳酸性酸中毒虽然发生率很低，但应予注意',
    contraindications: '2型糖尿病伴有酮症酸中毒、肝及肾功能不全（血清肌酐超过1.5mg/dl）、肺功能不全、心力衰竭、急性心肌梗死、严重感染和外伤、重大手术以及临床有低血压和缺氧情况等',
    drug_interactions: '与磺酰脲类药物合用有协同降血糖作用',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '硝苯地平缓释片',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日2次',
    warning: '低血压患者慎用',
    expiry_date: '2026-10-30',
    composition: '硝苯地平',
    indications: '1. 高血压 2. 冠心病、慢性稳定性心绞痛（劳累性心绞痛）',
    adverse_reactions: '常见服药后出现外周水肿（外周水肿与剂量相关，服用60mg/日时的发生率为4%，服用120mg/日则为12.5%）；头晕；头痛；恶心；乏力和面部潮红（10%）',
    contraindications: '对硝苯地平过敏者禁用，心源性休克，有KOCK小囊的患者（直肠结肠切除后作回肠造口），不可与利福平合用',
    drug_interactions: '与β-受体阻滞剂合用耐受性良好，但可能引起过度低血压',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '厄贝沙坦片',
    manufacturer: '赛诺菲安万特制药有限公司',
    usage: '一次1片，一日1次',
    warning: '孕妇禁用',
    expiry_date: '2027-03-01',
    composition: '厄贝沙坦',
    indications: '高血压病',
    adverse_reactions: '常见不良反应为：头痛、眩晕、心悸等，偶有咳嗽，一般程度都是轻微的，呈一过性，多数患者继续服药都能耐受',
    contraindications: '对本品过敏者禁用，妊娠和哺乳期妇女禁用',
    drug_interactions: '与利尿剂合用降压作用增强',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '甲硝唑片',
    manufacturer: '山东鲁抗医药股份有限公司',
    usage: '一次2片，一日3次，饭后服用',
    warning: '孕妇及哺乳期妇女禁用',
    expiry_date: '2026-11-15',
    composition: '甲硝唑',
    indications: '用于治疗肠道和肠外阿米巴病（如阿米巴肝脓肿、胸膜阿米巴病等）。还可用于治疗阴道滴虫病、小袋虫病和皮肤利什曼病、麦地那龙线虫感染等',
    adverse_reactions: '15～30%病例出现不良反应，以消化道反应最为常见，包括恶心、呕吐、食欲不振、腹部绞痛，一般不影响治疗；神经系统症状有头痛、眩晕，偶有感觉异常、肢体麻木、共济失调',
    contraindications: '有活动性中枢神经系统疾病和血液病者禁用，孕妇及哺乳期妇女禁用',
    drug_interactions: '本品能抑制华法林和其他口服抗凝药的代谢，加强它们的作用，引起凝血酶原时间延长',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童慎用'
  },
  {
    name: '阿奇霉素分散片',
    manufacturer: '辉瑞制药有限公司',
    usage: '一次2片，一日1次，连服3天',
    warning: '肝功能不全者慎用',
    expiry_date: '2027-02-14',
    composition: '阿奇霉素',
    indications: '化脓性链球菌引起的急性咽炎、急性扁桃体炎；敏感细菌引起的鼻窦炎、中耳炎、急性支气管炎、慢性支气管炎急性发作；肺炎链球菌、流感嗜血杆菌以及支原体所致的肺炎',
    adverse_reactions: '病人对本品的耐受性良好，不良反应发生率较低，多为轻到中度可逆。常见不良反应有：胃肠道反应（腹泻、恶心、腹痛、稀便、呕吐等）；皮肤反应（皮疹、瘙痒等）',
    contraindications: '对阿奇霉素、红霉素或其他任何大环内酯类药物过敏的患者禁用',
    drug_interactions: '与麦角衍生物合用可引起急性麦角毒性，症状为严重的末梢血管痉挛和感觉障碍',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童按体重给药'
  },
  {
    name: '氨酚黄那敏颗粒',
    manufacturer: '华润三九医药股份有限公司',
    usage: '一次1袋，一日3次',
    warning: '服药期间避免饮酒',
    expiry_date: '2026-07-20',
    composition: '对乙酰氨基酚、马来酸氯苯那敏、人工牛黄',
    indications: '适用于缓解儿童普通感冒及流行性感冒引起的发热、头痛、四肢酸痛、打喷嚏、流鼻涕、鼻塞、咽痛等症状',
    adverse_reactions: '有时有轻度头晕、乏力、恶心、上腹不适、口干、食欲缺乏和皮疹等，可自行恢复',
    contraindications: '严重肝肾功能不全者禁用',
    drug_interactions: '与酒类、镇静类药物同用可增加嗜睡',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '罗红霉素胶囊',
    manufacturer: '扬子江药业集团',
    usage: '一次2粒，一日2次，饭前服用',
    warning: '肝功能不全者减量使用',
    expiry_date: '2027-01-05',
    composition: '罗红霉素',
    indications: '化脓性链球菌引起的咽炎及扁桃体炎，敏感菌所致的鼻窦炎、中耳炎、急性支气管炎及口腔脓肿，肺炎支原体所致的肺炎，衣原体所致的尿道炎和宫颈炎，敏感细菌引起的皮肤软组织感染',
    adverse_reactions: '主要不良反应为腹痛、腹泻、恶心、呕吐等胃肠道反应，但发生率明显低于红霉素。偶见皮疹、皮肤瘙痒、头昏、头痛、肝功能异常（ALT及AST升高）、外周血细胞下降等',
    contraindications: '对本品中任何成分、红霉素或其他大环内酯类药物过敏者禁用',
    drug_interactions: '不可与麦角衍生物合用，否则可能引起麦角中毒',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童慎用'
  },
  {
    name: '多潘立酮片',
    manufacturer: '西安杨森制药有限公司',
    usage: '一次1片，一日3次，饭前15-30分钟服用',
    warning: '机械性肠梗阻患者禁用',
    expiry_date: '2026-12-10',
    composition: '多潘立酮',
    indications: '用于消化不良、腹胀、嗳气、恶心、呕吐、腹部胀痛',
    adverse_reactions: '偶见口干、头痛、失眠、神经过敏、头晕、嗜睡、倦怠、腹部痉挛、腹泻、皮疹、乳房胀痛、溢乳及男子乳房女性化等，多数症状可自行缓解',
    contraindications: '嗜铬细胞瘤、乳腺癌、机械性肠梗阻、胃肠出血等疾病患者禁用',
    drug_interactions: '与抗胆碱药合用可能拮抗本品的作用',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童慎用'
  },
  {
    name: '西咪替丁片',
    manufacturer: '中美天津史克制药有限公司',
    usage: '一次1片，一日2次，饭后服用',
    warning: '孕妇及哺乳期妇女慎用',
    expiry_date: '2027-04-20',
    composition: '西咪替丁',
    indications: '用于治疗十二指肠溃疡、胃溃疡、反流性食管炎、应激性溃疡及卓-艾（Zollinger-Ellison）综合征',
    adverse_reactions: '较常见的不良反应有腹泻、恶心、呕吐、口苦、口干、乏力、头晕、头痛等；较少见的有轻度皮疹、可逆性白细胞减少等',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林、苯妥英钠、地西泮、普萘洛尔等合用可使血药浓度升高',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童慎用'
  },
  {
    name: '阿司匹林肠溶片',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日1次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2027-05-15',
    composition: '阿司匹林',
    indications: '用于预防心肌梗死、脑卒中等血栓性疾病，也用于缓解轻至中度疼痛',
    adverse_reactions: '胃肠道反应较常见，如恶心、呕吐、上腹部不适、腹痛等；长期使用可引起胃溃疡、出血',
    contraindications: '对本品过敏者禁用，活动性溃疡病、出血体质者禁用',
    drug_interactions: '与抗凝药、糖皮质激素等合用可增加出血风险',
    special_populations: '孕妇禁用，哺乳期妇女慎用，儿童禁用'
  },
  {
    name: '对乙酰氨基酚片',
    manufacturer: '中美天津史克制药有限公司',
    usage: '一次1-2片，一日3-4次',
    warning: '严重肝肾功能不全者禁用',
    expiry_date: '2027-06-20',
    composition: '对乙酰氨基酚',
    indications: '用于普通感冒或流行性感冒引起的发热，也用于缓解轻至中度疼痛',
    adverse_reactions: '偶见皮疹、荨麻疹、药热及粒细胞减少；长期大量用药会导致肝肾功能异常',
    contraindications: '严重肝肾功能不全者禁用',
    drug_interactions: '长期大量使用与阿司匹林合用可增加肾毒性',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '氨溴索口服液',
    manufacturer: '勃林格殷格翰制药有限公司',
    usage: '一次10ml，一日2次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-03-10',
    composition: '盐酸氨溴索',
    indications: '用于急慢性呼吸道疾病引起的痰液粘稠、咳痰困难',
    adverse_reactions: '偶见皮疹、恶心、胃部不适、食欲缺乏、腹痛、腹泻',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗生素合用可提高抗生素在肺部的浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '右美沙芬片',
    manufacturer: '中美天津史克制药有限公司',
    usage: '一次1片，一日3-4次',
    warning: '孕妇及哺乳期妇女慎用',
    expiry_date: '2027-04-25',
    composition: '氢溴酸右美沙芬',
    indications: '用于干咳，包括上呼吸道感染（如感冒和咽炎）、支气管炎等引起的咳嗽',
    adverse_reactions: '可见头晕、头痛、嗜睡、易激动、嗳气、食欲缺乏、便秘、恶心、皮肤过敏等',
    contraindications: '妊娠3个月内妇女、有精神病史者禁用',
    drug_interactions: '与单胺氧化酶抑制剂合用可致高热、昏迷',
    special_populations: '孕妇禁用，哺乳期妇女慎用，儿童慎用'
  },
  {
    name: '氨茶碱片',
    manufacturer: '上海信谊药厂有限公司',
    usage: '一次1片，一日2-3次',
    warning: '活动性消化溃疡患者禁用',
    expiry_date: '2027-02-15',
    composition: '氨茶碱',
    indications: '用于支气管哮喘、喘息型支气管炎、阻塞性肺气肿等缓解喘息症状',
    adverse_reactions: '常见恶心、呕吐、易激动、失眠等，剂量过大可出现心动过速、心律失常',
    contraindications: '对本品过敏者、活动性消化溃疡患者、未经控制的惊厥性疾病患者禁用',
    drug_interactions: '与西咪替丁、大环内酯类抗生素合用可使血药浓度升高',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童慎用'
  },
  {
    name: '雷尼替丁胶囊',
    manufacturer: '杭州民生药业有限公司',
    usage: '一次1粒，一日2次',
    warning: '孕妇及哺乳期妇女慎用',
    expiry_date: '2027-05-30',
    composition: '盐酸雷尼替丁',
    indications: '用于胃及十二指肠溃疡、反流性食管炎、卓-艾综合征',
    adverse_reactions: '常见头痛、头晕、乏力、便秘、腹泻等；偶见皮疹、荨麻疹',
    contraindications: '对本品过敏者禁用，8岁以下儿童禁用',
    drug_interactions: '与华法林合用可使凝血酶原时间延长',
    special_populations: '孕妇慎用，哺乳期妇女慎用，8岁以下儿童禁用'
  },
  {
    name: '法莫替丁片',
    manufacturer: '山德士制药有限公司',
    usage: '一次1片，一日2次',
    warning: '孕妇及哺乳期妇女慎用',
    expiry_date: '2027-06-10',
    composition: '法莫替丁',
    indications: '用于胃及十二指肠溃疡、反流性食管炎、卓-艾综合征',
    adverse_reactions: '常见头痛、头晕、便秘、腹泻等；偶见皮疹、荨麻疹',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用可使凝血酶原时间延长',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童慎用'
  },
  {
    name: '双氯芬酸钠肠溶片',
    manufacturer: '北京诺华制药有限公司',
    usage: '一次1片，一日2次',
    warning: '活动性消化道溃疡患者禁用',
    expiry_date: '2027-04-05',
    composition: '双氯芬酸钠',
    indications: '用于缓解类风湿关节炎、骨关节炎、强直性脊柱炎、痛风性关节炎等各种慢性关节炎的急性发作期或持续性的关节肿痛症状',
    adverse_reactions: '常见胃肠道反应如腹痛、腹泻、恶心、消化不良、腹胀、呕吐等',
    contraindications: '对本品过敏者、活动性消化道溃疡患者禁用',
    drug_interactions: '与阿司匹林或其他非甾体抗炎药合用可增加胃肠道不良反应',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '塞来昔布胶囊',
    manufacturer: '辉瑞制药有限公司',
    usage: '一次1粒，一日1次',
    warning: '对磺胺类药物过敏者禁用',
    expiry_date: '2027-03-20',
    composition: '塞来昔布',
    indications: '用于缓解骨关节炎的症状和体征、缓解成人类风湿性关节炎的症状和体征、治疗急性疼痛',
    adverse_reactions: '常见上呼吸道感染、消化不良、腹泻、腹痛、头痛、头晕等',
    contraindications: '对本品过敏者、已知对磺胺类药物过敏者禁用',
    drug_interactions: '与华法林合用可增加出血风险',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '美洛昔康片',
    manufacturer: '勃林格殷格翰制药有限公司',
    usage: '一次1片，一日1次',
    warning: '活动性消化道溃疡患者禁用',
    expiry_date: '2027-05-15',
    composition: '美洛昔康',
    indications: '用于骨关节炎的症状性治疗和疼痛性骨关节炎的症状治疗',
    adverse_reactions: '常见消化不良、恶心、呕吐、腹痛、腹泻、便秘、胀气等',
    contraindications: '对本品过敏者、活动性消化道溃疡患者禁用',
    drug_interactions: '与华法林合用可增加出血风险',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '依托考昔片',
    manufacturer: '默沙东制药有限公司',
    usage: '一次1片，一日1次',
    warning: '活动性消化道溃疡患者禁用',
    expiry_date: '2027-04-10',
    composition: '依托考昔',
    indications: '用于骨关节炎急性发作和慢性期的症状和体征治疗',
    adverse_reactions: '常见乏力、头晕、上腹部不适、消化不良等',
    contraindications: '对本品过敏者、活动性消化道溃疡患者禁用',
    drug_interactions: '与华法林合用可增加出血风险',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '洛索洛芬钠片',
    manufacturer: '第一三共制药有限公司',
    usage: '一次1片，一日3次',
    warning: '活动性消化道溃疡患者禁用',
    expiry_date: '2027-06-25',
    composition: '洛索洛芬钠',
    indications: '用于慢性风湿性关节炎、变形性关节炎、腰痛、肩周炎、颈肩腕综合征等的消炎和镇痛',
    adverse_reactions: '常见腹痛、腹泻、恶心、呕吐、食欲不振等',
    contraindications: '对本品过敏者、活动性消化道溃疡患者禁用',
    drug_interactions: '与抗凝药合用可增加出血风险',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '酮洛芬缓释胶囊',
    manufacturer: '四川蜀中药业集团',
    usage: '一次1粒，一日2次',
    warning: '活动性消化道溃疡患者禁用',
    expiry_date: '2027-03-05',
    composition: '酮洛芬',
    indications: '用于类风湿关节炎、骨关节炎、强直性脊柱炎、痛风性关节炎等各种慢性关节炎的急性发作期或持续性的关节肿痛症状',
    adverse_reactions: '常见胃肠道反应如腹痛、腹泻、恶心、消化不良、腹胀、呕吐等',
    contraindications: '对本品过敏者、活动性消化道溃疡患者禁用',
    drug_interactions: '与阿司匹林或其他非甾体抗炎药合用可增加胃肠道不良反应',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '吲哚美辛胶囊',
    manufacturer: '江苏恒瑞医药股份有限公司',
    usage: '一次1粒，一日2-3次',
    warning: '活动性消化道溃疡患者禁用',
    expiry_date: '2027-05-20',
    composition: '吲哚美辛',
    indications: '用于缓解类风湿关节炎、骨关节炎、强直性脊柱炎、痛风性关节炎等各种慢性关节炎的急性发作期或持续性的关节肿痛症状',
    adverse_reactions: '常见胃肠道反应如腹痛、腹泻、恶心、消化不良、腹胀、呕吐等',
    contraindications: '对本品过敏者、活动性消化道溃疡患者禁用',
    drug_interactions: '与阿司匹林或其他非甾体抗炎药合用可增加胃肠道不良反应',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '萘普生片',
    manufacturer: '中美天津史克制药有限公司',
    usage: '一次1片，一日2次',
    warning: '活动性消化道溃疡患者禁用',
    expiry_date: '2027-04-15',
    composition: '萘普生',
    indications: '用于缓解轻至中度疼痛，如头痛、关节痛、偏头痛、牙痛、肌肉痛、神经痛、痛经',
    adverse_reactions: '常见胃肠道反应如腹痛、腹泻、恶心、消化不良、腹胀、呕吐等',
    contraindications: '对本品过敏者、活动性消化道溃疡患者禁用',
    drug_interactions: '与阿司匹林或其他非甾体抗炎药合用可增加胃肠道不良反应',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '氯苯那敏片',
    manufacturer: '上海信谊药厂有限公司',
    usage: '一次1片，一日3次',
    warning: '服药期间避免驾驶车辆',
    expiry_date: '2027-02-20',
    composition: '马来酸氯苯那敏',
    indications: '用于过敏性鼻炎、过敏性结膜炎、荨麻疹、皮肤过敏等',
    adverse_reactions: '常见嗜睡、口干、乏力、头晕、头痛等',
    contraindications: '对本品过敏者、癫痫患者禁用',
    drug_interactions: '与酒精、镇静催眠药合用可增强嗜睡作用',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童慎用'
  },
  {
    name: '西替利嗪片',
    manufacturer: '比利时联合化工集团',
    usage: '一次1片，一日1次',
    warning: '严重肝肾功能不全者慎用',
    expiry_date: '2027-03-25',
    composition: '盐酸西替利嗪',
    indications: '用于季节性或常年性过敏性鼻炎、由过敏原引起的荨麻疹及皮肤瘙痒',
    adverse_reactions: '常见嗜睡、口干、乏力、头痛等',
    contraindications: '对本品过敏者、严重肾功能不全者禁用',
    drug_interactions: '与镇静催眠药合用可增强嗜睡作用',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '非索非那定片',
    manufacturer: '先灵葆雅制药有限公司',
    usage: '一次1片，一日2次',
    warning: '严重肝肾功能不全者慎用',
    expiry_date: '2027-04-10',
    composition: '盐酸非索非那定',
    indications: '用于季节性过敏性鼻炎、常年性过敏性鼻炎、慢性荨麻疹',
    adverse_reactions: '常见嗜睡、口干、乏力、头痛等',
    contraindications: '对本品过敏者、严重肾功能不全者禁用',
    drug_interactions: '与镇静催眠药合用可增强嗜睡作用',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童慎用'
  },
  {
    name: '左西替利嗪片',
    manufacturer: '比利时联合化工集团',
    usage: '一次1片，一日1次',
    warning: '严重肝肾功能不全者慎用',
    expiry_date: '2027-05-05',
    composition: '盐酸左西替利嗪',
    indications: '用于季节性或常年性过敏性鼻炎、由过敏原引起的荨麻疹及皮肤瘙痒',
    adverse_reactions: '常见嗜睡、口干、乏力、头痛等',
    contraindications: '对本品过敏者、严重肾功能不全者禁用',
    drug_interactions: '与镇静催眠药合用可增强嗜睡作用',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '孟鲁司特钠片',
    manufacturer: '默沙东制药有限公司',
    usage: '一次1片，一日1次，睡前服用',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-06-15',
    composition: '孟鲁司特钠',
    indications: '用于哮喘的预防和长期治疗，包括预防白天和夜间的哮喘症状，治疗对阿司匹林敏感的哮喘患者以及预防运动诱发的支气管收缩',
    adverse_reactions: '常见腹痛、头痛、口干等',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与茶碱合用需监测茶碱血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '福莫特罗吸入剂',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次1-2喷，一日2次',
    warning: '甲状腺功能亢进者慎用',
    expiry_date: '2027-03-30',
    composition: '富马酸福莫特罗',
    indications: '用于治疗支气管哮喘、慢性支气管炎、肺气肿等伴有支气管痉挛的肺部疾病',
    adverse_reactions: '常见心悸、头痛、震颤等',
    contraindications: '对本品过敏者、未控制的糖尿病禁用',
    drug_interactions: '与β-受体阻滞剂合用可拮抗本品作用',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '沙丁胺醇气雾剂',
    manufacturer: '葛兰素史克制药有限公司',
    usage: '一次1-2喷，必要时使用',
    warning: '甲状腺功能亢进者慎用',
    expiry_date: '2027-04-20',
    composition: '硫酸沙丁胺醇',
    indications: '用于缓解哮喘或慢性阻塞性肺病患者的支气管痉挛',
    adverse_reactions: '常见心悸、头痛、震颤等',
    contraindications: '对本品过敏者、未控制的糖尿病禁用',
    drug_interactions: '与β-受体阻滞剂合用可拮抗本品作用',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '布奈德吸入剂',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次1-2喷，一日2次',
    warning: '活动性肺结核患者禁用',
    expiry_date: '2027-05-10',
    composition: '布地奈德',
    indications: '用于支气管哮喘的预防和长期治疗',
    adverse_reactions: '常见咽喉刺激、咳嗽、声音嘶哑等',
    contraindications: '对本品过敏者、活动性肺结核患者禁用',
    drug_interactions: '与酮康唑合用可提高本品血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '氟替卡松吸入剂',
    manufacturer: '葛兰素史克制药有限公司',
    usage: '一次1-2喷，一日2次',
    warning: '活动性肺结核患者禁用',
    expiry_date: '2027-06-05',
    composition: '丙酸氟替卡松',
    indications: '用于支气管哮喘的预防和长期治疗',
    adverse_reactions: '常见咽喉刺激、咳嗽、声音嘶哑等',
    contraindications: '对本品过敏者、活动性肺结核患者禁用',
    drug_interactions: '与酮康唑合用可提高本品血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '氨溴索片',
    manufacturer: '勃林格殷格翰制药有限公司',
    usage: '一次1片，一日3次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-03-15',
    composition: '盐酸氨溴索',
    indications: '用于急慢性呼吸道疾病引起的痰液粘稠、咳痰困难',
    adverse_reactions: '偶见皮疹、恶心、胃部不适、食欲缺乏、腹痛、腹泻',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗生素合用可提高抗生素在肺部的浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '乙酰半胱氨酸颗粒',
    manufacturer: '浙江医药股份有限公司',
    usage: '一次1袋，一日3次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-04-25',
    composition: '乙酰半胱氨酸',
    indications: '用于浓稠痰粘液过多的呼吸系统疾病',
    adverse_reactions: '偶见恶心、呕吐、上腹部不适、腹泻、腹痛',
    contraindications: '对本品过敏者、哮喘患者禁用',
    drug_interactions: '与抗生素合用可提高抗生素在肺部的浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '氨溴索口服溶液',
    manufacturer: '勃林格殷格翰制药有限公司',
    usage: '一次10ml，一日2次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-05-20',
    composition: '盐酸氨溴索',
    indications: '用于急慢性呼吸道疾病引起的痰液粘稠、咳痰困难',
    adverse_reactions: '偶见皮疹、恶心、胃部不适、食欲缺乏、腹痛、腹泻',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗生素合用可提高抗生素在肺部的浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '复方甘草口服液',
    manufacturer: '北京同仁堂股份有限公司',
    usage: '一次10ml，一日3次',
    warning: '运动员慎用',
    expiry_date: '2027-02-28',
    composition: '甘草流浸膏、阿片粉、樟脑、八角茴香油、苯甲酸钠',
    indications: '用于镇咳祛痰',
    adverse_reactions: '有轻微的恶心、呕吐反应',
    contraindications: '对本品成分过敏者禁用，孕妇及哺乳期妇女禁用',
    drug_interactions: '服用本品时注意避免同时服用强力镇咳药',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童慎用'
  },
  {
    name: '枇杷止咳露',
    manufacturer: '广州潘高寿药厂',
    usage: '一次15ml，一日3次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-03-10',
    composition: '枇杷叶、薄荷脑、桔梗流浸膏、氯化铵等',
    indications: '用于镇咳祛痰',
    adverse_reactions: '偶见恶心、呕吐',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与强力镇咳药合用需谨慎',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '川贝枇杷膏',
    manufacturer: '广州潘高寿药厂',
    usage: '一次15g，一日3次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-04-15',
    composition: '川贝母、枇杷叶、桔梗、薄荷脑等',
    indications: '用于镇咳祛痰',
    adverse_reactions: '偶见恶心、呕吐',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与强力镇咳药合用需谨慎',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '急支糖浆',
    manufacturer: '广州潘高寿药厂',
    usage: '一次20ml，一日3次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-05-20',
    composition: '鱼腥草、金荞麦、四季青、麻黄等',
    indications: '用于镇咳祛痰',
    adverse_reactions: '偶见恶心、呕吐',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与强力镇咳药合用需谨慎',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '肺力咳合剂',
    manufacturer: '广州潘高寿药厂',
    usage: '一次20ml，一日3次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-06-10',
    composition: '黄芩、前胡、桔梗、百部等',
    indications: '用于镇咳祛痰',
    adverse_reactions: '偶见恶心、呕吐',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与强力镇咳药合用需谨慎',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '强力枇杷露',
    manufacturer: '广州潘高寿药厂',
    usage: '一次15ml，一日3次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-03-25',
    composition: '枇杷叶、薄荷脑、桔梗流浸膏、氯化铵等',
    indications: '用于镇咳祛痰',
    adverse_reactions: '偶见恶心、呕吐',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与强力镇咳药合用需谨慎',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '复方鲜竹沥液',
    manufacturer: '江西济民可信药业有限公司',
    usage: '一次20ml，一日2-3次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-04-30',
    composition: '鲜竹沥、鱼腥草、生半夏、生姜等',
    indications: '用于镇咳祛痰',
    adverse_reactions: '偶见恶心、呕吐',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与强力镇咳药合用需谨慎',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '小儿氨酚黄那敏颗粒',
    manufacturer: '华润三九医药股份有限公司',
    usage: '一次1袋，一日3次',
    warning: '服药期间避免饮酒',
    expiry_date: '2027-02-15',
    composition: '对乙酰氨基酚、马来酸氯苯那敏、人工牛黄',
    indications: '适用于缓解儿童普通感冒及流行性感冒引起的发热、头痛、四肢酸痛、打喷嚏、流鼻涕、鼻塞、咽痛等症状',
    adverse_reactions: '有时有轻度头晕、乏力、恶心、上腹不适、口干、食欲缺乏和皮疹等，可自行恢复',
    contraindications: '严重肝肾功能不全者禁用',
    drug_interactions: '与酒类、镇静类药物同用可增加嗜睡',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '小儿布洛芬混悬液',
    manufacturer: '中美天津史克制药有限公司',
    usage: '一次5-10ml，一日3-4次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-05-10',
    composition: '布洛芬',
    indications: '用于儿童普通感冒或流行性感冒引起的发热，也用于缓解儿童轻至中度疼痛',
    adverse_reactions: '少数病人可出现恶心、呕吐、胃烧灼感或轻度消化不良、胃肠道溃疡及出血、转氨酶升高、头痛、头晕、耳鸣、视力模糊等',
    contraindications: '对本品及其他非甾体抗炎药过敏者禁用，孕妇及哺乳期妇女禁用',
    drug_interactions: '与阿司匹林或其他水杨酸类药物同用时，药效不增强，而胃肠道不良反应及出血倾向发生率增高',
    special_populations: '6个月以下婴儿禁用，儿童按体重给药'
  },
  {
    name: '小儿氨溴索口服液',
    manufacturer: '勃林格殷格翰制药有限公司',
    usage: '一次2.5-5ml，一日2-3次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-03-20',
    composition: '盐酸氨溴索',
    indications: '用于儿童急慢性呼吸道疾病引起的痰液粘稠、咳痰困难',
    adverse_reactions: '偶见皮疹、恶心、胃部不适、食欲缺乏、腹痛、腹泻',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗生素合用可提高抗生素在肺部的浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童按体重给药'
  },
  {
    name: '小儿肺热咳喘口服液',
    manufacturer: '广州潘高寿药厂',
    usage: '一次10ml，一日3次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-04-25',
    composition: '麻黄、苦杏仁、石膏、甘草等',
    indications: '用于小儿肺热咳喘',
    adverse_reactions: '偶见恶心、呕吐',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与强力镇咳药合用需谨慎',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '小儿清热止咳口服液',
    manufacturer: '广州潘高寿药厂',
    usage: '一次10ml，一日3次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-05-15',
    composition: '麻黄、苦杏仁、石膏、甘草等',
    indications: '用于小儿肺热咳喘',
    adverse_reactions: '偶见恶心、呕吐',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与强力镇咳药合用需谨慎',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '小儿氨酚烷胺颗粒',
    manufacturer: '华润三九医药股份有限公司',
    usage: '一次1袋，一日3次',
    warning: '服药期间避免饮酒',
    expiry_date: '2027-03-10',
    composition: '对乙酰氨基酚、盐酸金刚烷胺、马来酸氯苯那敏、人工牛黄',
    indications: '适用于缓解儿童普通感冒及流行性感冒引起的发热、头痛、四肢酸痛、打喷嚏、流鼻涕、鼻塞、咽痛等症状',
    adverse_reactions: '有时有轻度头晕、乏力、恶心、上腹不适、口干、食欲缺乏和皮疹等，可自行恢复',
    contraindications: '严重肝肾功能不全者禁用',
    drug_interactions: '与酒类、镇静类药物同用可增加嗜睡',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '小儿止咳糖浆',
    manufacturer: '广州潘高寿药厂',
    usage: '一次10ml，一日3次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-04-20',
    composition: '枇杷叶、薄荷脑、桔梗流浸膏、氯化铵等',
    indications: '用于小儿镇咳祛痰',
    adverse_reactions: '偶见恶心、呕吐',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与强力镇咳药合用需谨慎',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '小儿感冒颗粒',
    manufacturer: '华润三九医药股份有限公司',
    usage: '一次1袋，一日3次',
    warning: '服药期间忌烟酒及辛辣生冷食物',
    expiry_date: '2027-02-25',
    composition: '三叉苦、金盏银盘、野菊花、岗梅、咖啡因、对乙酰氨基酚、马来酸氯苯那敏、薄荷油',
    indications: '解热镇痛。用于儿童感冒引起的头痛，发热，鼻塞，流涕，咽痛',
    adverse_reactions: '偶见皮疹、荨麻疹、药热及粒细胞减少；可见困倦、嗜睡、口渴、虚弱感；长期大量用药会导致肝肾功能异常',
    contraindications: '严重肝肾功能不全者禁用',
    drug_interactions: '与酒类、镇静类药物同用可增加嗜睡',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '小儿氨溴索颗粒',
    manufacturer: '勃林格殷格翰制药有限公司',
    usage: '一次1袋，一日2-3次',
    warning: '对本品过敏者禁用',
    expiry_date: '2027-03-30',
    composition: '盐酸氨溴索',
    indications: '用于儿童急慢性呼吸道疾病引起的痰液粘稠、咳痰困难',
    adverse_reactions: '偶见皮疹、恶心、胃部不适、食欲缺乏、腹痛、腹泻',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗生素合用可提高抗生素在肺部的浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童按体重给药'
  },
  {
    name: '阿司匹林片',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日3次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2027-05-15',
    composition: '阿司匹林',
    indications: '用于缓解轻至中度疼痛',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林泡腾片',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，溶于水中服用',
    warning: '胃溃疡患者禁用',
    expiry_date: '2027-06-20',
    composition: '阿司匹林',
    indications: '用于缓解轻至中度疼痛',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林缓释片',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日1次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2027-07-10',
    composition: '阿司匹林',
    indications: '用于缓解轻至中度疼痛',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林分散片',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日3次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2027-08-05',
    composition: '阿司匹林',
    indications: '用于缓解轻至中度疼痛',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林咀嚼片',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日3次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2027-09-15',
    composition: '阿司匹林',
    indications: '用于缓解轻至中度疼痛',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林维生素C泡腾片',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，溶于水中服用',
    warning: '胃溃疡患者禁用',
    expiry_date: '2027-10-20',
    composition: '阿司匹林、维生素C',
    indications: '用于缓解轻至中度疼痛',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林双嘧达莫缓释胶囊',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1粒，一日2次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2027-11-10',
    composition: '阿司匹林、双嘧达莫',
    indications: '用于预防血栓形成',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林赖氨酸盐',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日3次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2027-12-05',
    composition: '阿司匹林赖氨酸盐',
    indications: '用于缓解轻至中度疼痛',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林镁',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日3次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2028-01-15',
    composition: '阿司匹林镁',
    indications: '用于缓解轻至中度疼痛',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林锌',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日3次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2028-02-20',
    composition: '阿司匹林锌',
    indications: '用于缓解轻至中度疼痛',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林钙',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日3次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2028-03-10',
    composition: '阿司匹林钙',
    indications: '用于缓解轻至中度疼痛',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林钾',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日3次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2028-04-15',
    composition: '阿司匹林钾',
    indications: '用于缓解轻至中度疼痛',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林铝',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日3次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2028-05-20',
    composition: '阿司匹林铝',
    indications: '用于缓解轻至中度疼痛',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林氯吡格雷',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日1次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2028-06-10',
    composition: '阿司匹林、氯吡格雷',
    indications: '用于预防血栓形成',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林华法林',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日1次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2028-07-15',
    composition: '阿司匹林、华法林',
    indications: '用于预防血栓形成',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林肝素',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日1次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2028-08-20',
    composition: '阿司匹林、肝素',
    indications: '用于预防血栓形成',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林低分子肝素',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日1次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2028-09-10',
    composition: '阿司匹林、低分子肝素',
    indications: '用于预防血栓形成',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林替格瑞洛',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日2次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2028-10-15',
    composition: '阿司匹林、替格瑞洛',
    indications: '用于预防血栓形成',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿司匹林普拉格雷',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日1次',
    warning: '胃溃疡患者禁用',
    expiry_date: '2028-11-20',
    composition: '阿司匹林、普拉格雷',
    indications: '用于预防血栓形成',
    adverse_reactions: '恶心、呕吐、上腹部不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗凝药合用增加出血风险',
    special_populations: '孕妇禁用，儿童禁用'
  },
  {
    name: '阿莫西林分散片',
    manufacturer: '云南白药集团',
    usage: '一次2片，一日3次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2027-01-10',
    composition: '阿莫西林',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林颗粒',
    manufacturer: '云南白药集团',
    usage: '一次1袋，一日3次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2027-02-15',
    composition: '阿莫西林',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林干混悬剂',
    manufacturer: '云南白药集团',
    usage: '一次1袋，一日3次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2027-03-20',
    composition: '阿莫西林',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林口服液',
    manufacturer: '云南白药集团',
    usage: '一次10ml，一日3次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2027-04-10',
    composition: '阿莫西林',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林咀嚼片',
    manufacturer: '云南白药集团',
    usage: '一次2片，一日3次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2027-05-15',
    composition: '阿莫西林',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林克拉维酸钾片',
    manufacturer: '云南白药集团',
    usage: '一次1片，一日2次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2027-06-20',
    composition: '阿莫西林、克拉维酸钾',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林克拉维酸钾分散片',
    manufacturer: '云南白药集团',
    usage: '一次2片，一日2次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2027-07-10',
    composition: '阿莫西林、克拉维酸钾',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林克拉维酸钾颗粒',
    manufacturer: '云南白药集团',
    usage: '一次1袋，一日2次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2027-08-15',
    composition: '阿莫西林、克拉维酸钾',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林克拉维酸钾干混悬剂',
    manufacturer: '云南白药集团',
    usage: '一次1袋，一日2次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2027-09-20',
    composition: '阿莫西林、克拉维酸钾',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林舒巴坦钠片',
    manufacturer: '云南白药集团',
    usage: '一次1片，一日2次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2027-10-10',
    composition: '阿莫西林、舒巴坦钠',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林他唑巴坦钠片',
    manufacturer: '云南白药集团',
    usage: '一次1片，一日2次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2027-11-15',
    composition: '阿莫西林、他唑巴坦钠',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林钠',
    manufacturer: '云南白药集团',
    usage: '一次1g，一日3次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2027-12-20',
    composition: '阿莫西林钠',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林钠舒巴坦钠',
    manufacturer: '云南白药集团',
    usage: '一次1.5g，一日2次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2028-01-10',
    composition: '阿莫西林钠、舒巴坦钠',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林钠他唑巴坦钠',
    manufacturer: '云南白药集团',
    usage: '一次1.5g，一日2次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2028-02-15',
    composition: '阿莫西林钠、他唑巴坦钠',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林钠克拉维酸钾',
    manufacturer: '云南白药集团',
    usage: '一次1.2g，一日2次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2028-03-20',
    composition: '阿莫西林钠、克拉维酸钾',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林钠注射剂',
    manufacturer: '云南白药集团',
    usage: '一次1g，一日3次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2028-04-10',
    composition: '阿莫西林钠',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '阿莫西林钠粉针剂',
    manufacturer: '云南白药集团',
    usage: '一次1g，一日3次',
    warning: '青霉素过敏者禁用',
    expiry_date: '2028-05-15',
    composition: '阿莫西林钠',
    indications: '用于敏感菌所致的呼吸道感染',
    adverse_reactions: '恶心、呕吐、腹泻',
    contraindications: '青霉素过敏者禁用',
    drug_interactions: '与丙磺舒合用提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑片',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次1片，一日1次',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2027-01-10',
    composition: '奥美拉唑',
    indications: '用于胃溃疡、十二指肠溃疡',
    adverse_reactions: '头痛、腹泻、恶心',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用增加出血风险',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑胶囊',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次1粒，一日1次',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2027-02-15',
    composition: '奥美拉唑',
    indications: '用于胃溃疡、十二指肠溃疡',
    adverse_reactions: '头痛、腹泻、恶心',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用增加出血风险',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑镁肠溶片',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次1片，一日1次',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2027-03-20',
    composition: '奥美拉唑镁',
    indications: '用于胃溃疡、十二指肠溃疡',
    adverse_reactions: '头痛、腹泻、恶心',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用增加出血风险',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑镁肠溶胶囊',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次1粒，一日1次',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2027-04-10',
    composition: '奥美拉唑镁',
    indications: '用于胃溃疡、十二指肠溃疡',
    adverse_reactions: '头痛、腹泻、恶心',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用增加出血风险',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑钠',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次40mg，一日1次',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2027-05-15',
    composition: '奥美拉唑钠',
    indications: '用于胃溃疡、十二指肠溃疡',
    adverse_reactions: '头痛、腹泻、恶心',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用增加出血风险',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑钠注射剂',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次40mg，一日1次',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2027-06-20',
    composition: '奥美拉唑钠',
    indications: '用于胃溃疡、十二指肠溃疡',
    adverse_reactions: '头痛、腹泻、恶心',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用增加出血风险',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑钠粉针剂',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次40mg，一日1次',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2027-07-10',
    composition: '奥美拉唑钠',
    indications: '用于胃溃疡、十二指肠溃疡',
    adverse_reactions: '头痛、腹泻、恶心',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用增加出血风险',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑碳酸氢钠胶囊',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次1粒，一日1次',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2027-08-15',
    composition: '奥美拉唑、碳酸氢钠',
    indications: '用于胃溃疡、十二指肠溃疡',
    adverse_reactions: '头痛、腹泻、恶心',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用增加出血风险',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑碳酸氢钠片',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次1片，一日1次',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2027-09-20',
    composition: '奥美拉唑、碳酸氢钠',
    indications: '用于胃溃疡、十二指肠溃疡',
    adverse_reactions: '头痛、腹泻、恶心',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用增加出血风险',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑碳酸氢钠咀嚼片',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次1片，一日1次',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2027-10-10',
    composition: '奥美拉唑、碳酸氢钠',
    indications: '用于胃溃疡、十二指肠溃疡',
    adverse_reactions: '头痛、腹泻、恶心',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用增加出血风险',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑碳酸氢钠泡腾片',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次1片，溶于水中服用',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2027-11-15',
    composition: '奥美拉唑、碳酸氢钠',
    indications: '用于胃溃疡、十二指肠溃疡',
    adverse_reactions: '头痛、腹泻、恶心',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用增加出血风险',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑碳酸氢钠分散片',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次1片，一日1次',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2027-12-20',
    composition: '奥美拉唑、碳酸氢钠',
    indications: '用于胃溃疡、十二指肠溃疡',
    adverse_reactions: '头痛、腹泻、恶心',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用增加出血风险',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑碳酸氢钠干混悬剂',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次1袋，一日1次',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2028-01-10',
    composition: '奥美拉唑、碳酸氢钠',
    indications: '用于胃溃疡、十二指肠溃疡',
    adverse_reactions: '头痛、腹泻、恶心',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用增加出血风险',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑碳酸氢钠口服液',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次10ml，一日1次',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2028-02-15',
    composition: '奥美拉唑、碳酸氢钠',
    indications: '用于胃溃疡、十二指肠溃疡',
    adverse_reactions: '头痛、腹泻、恶心',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用增加出血风险',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '奥美拉唑碳酸氢钠颗粒',
    manufacturer: '阿斯利康制药有限公司',
    usage: '一次1袋，一日1次',
    warning: '严重肾功能不全者禁用',
    expiry_date: '2028-03-20',
    composition: '奥美拉唑、碳酸氢钠',
    indications: '用于胃溃疡、十二指肠溃疡',
    adverse_reactions: '头痛、腹泻、恶心',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用增加出血风险',
    special_populations: '孕妇慎用，哺乳期妇女慎用'
  },
  {
    name: '复方氨酚烷胺片',
    manufacturer: '华润三九医药股份有限公司',
    usage: '一次1片，一日2次',
    warning: '服药期间避免饮酒，孕妇及哺乳期妇女慎用',
    expiry_date: '2027-02-10',
    composition: '对乙酰氨基酚、盐酸金刚烷胺、马来酸氯苯那敏、人工牛黄、咖啡因',
    indications: '用于缓解普通感冒及流行性感冒引起的发热、头痛、四肢酸痛、打喷嚏、流鼻涕、鼻塞、咽痛等症状',
    adverse_reactions: '有时有轻度头晕、乏力、恶心、上腹不适、口干、食欲缺乏和皮疹等，可自行恢复',
    contraindications: '严重肝肾功能不全者禁用',
    drug_interactions: '与酒类、镇静类药物同用可增加嗜睡',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童不推荐使用'
  },
  {
    name: '连花清瘟胶囊',
    manufacturer: '石家庄以岭药业股份有限公司',
    usage: '一次4粒，一日3次',
    warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
    expiry_date: '2027-05-15',
    composition: '连翘、金银花、炙麻黄、炒苦杏仁、石膏、板蓝根、绵马贯众、鱼腥草、广藿香、大黄、红景天、薄荷脑、甘草',
    indications: '用于治疗流行性感冒属热毒袭肺证，症见发热、恶寒、肌肉酸痛、鼻塞流涕、咳嗽、头痛、咽干咽痛、舌偏红、苔黄或黄腻等',
    adverse_reactions: '偶见皮疹、恶心、腹泻等',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '不宜与滋补性中药同时服用',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '头孢克肟分散片',
    manufacturer: '上海新亚药业闵行有限公司',
    usage: '一次1片，一日2次',
    warning: '对头孢菌素类抗生素过敏者禁用',
    expiry_date: '2027-03-20',
    composition: '头孢克肟',
    indications: '适用于敏感菌所致的呼吸道感染、泌尿系统感染、胆道感染等',
    adverse_reactions: '恶心、呕吐、腹泻等',
    contraindications: '对头孢菌素类抗生素过敏者禁用',
    drug_interactions: '与丙磺舒合用可提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '左氧氟沙星片',
    manufacturer: '广东东阳光药业有限公司',
    usage: '一次1片，一日2次',
    warning: '对喹诺酮类药物过敏者禁用，18岁以下未成年人禁用',
    expiry_date: '2027-04-10',
    composition: '左氧氟沙星',
    indications: '适用于敏感细菌所引起的轻、中度感染',
    adverse_reactions: '恶心、呕吐、腹部不适、腹泻等',
    contraindications: '对喹诺酮类药物过敏者禁用，孕妇及哺乳期妇女禁用',
    drug_interactions: '与含镁或铝的抗酸药合用可降低吸收',
    special_populations: '18岁以下患者禁用，孕妇禁用，哺乳期妇女禁用'
  },
  {
    name: '利巴韦林颗粒',
    manufacturer: '贵州良济药业有限公司',
    usage: '一次1袋，一日3次',
    warning: '孕妇及哺乳期妇女禁用',
    expiry_date: '2027-06-15',
    composition: '利巴韦林',
    indications: '用于呼吸道合胞病毒引起的病毒性肺炎与支气管炎',
    adverse_reactions: '恶心、呕吐、腹泻等',
    contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女禁用',
    drug_interactions: '与齐多夫定合用可能拮抗',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童减量使用'
  },
  {
    name: '阿昔洛韦片',
    manufacturer: '瑞阳制药(上海)有限公司',
    usage: '一次2片，一日5次',
    warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
    expiry_date: '2027-07-20',
    composition: '阿昔洛韦',
    indications: '用于单纯疱疹病毒感染',
    adverse_reactions: '恶心、呕吐、腹泻等',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与丙磺舒合用可提高血药浓度',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '雷贝拉唑钠肠溶片',
    manufacturer: '上海上药信谊药厂有限公司',
    usage: '一次1片，一日1次',
    warning: '对本品过敏者禁用，孕妇及哺乳期妇女禁用',
    expiry_date: '2027-08-25',
    composition: '雷贝拉唑钠',
    indications: '用于胃溃疡、十二指肠溃疡、反流性食管炎',
    adverse_reactions: '恶心、呕吐、腹泻等',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与华法林合用可使凝血酶原时间延长',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童不推荐使用'
  },
  {
    name: '氨氯地平片',
    manufacturer: '辉瑞制药有限公司',
    usage: '一次1片，一日1次',
    warning: '对本品过敏者禁用，孕妇及哺乳期妇女禁用',
    expiry_date: '2027-09-10',
    composition: '苯磺酸氨氯地平',
    indications: '用于高血压、心绞痛',
    adverse_reactions: '面部潮红、头痛、心悸、踝部水肿等',
    contraindications: '对本品过敏者禁用，严重低血压患者禁用',
    drug_interactions: '与西咪替丁合用可提高血药浓度',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '缬沙坦胶囊',
    manufacturer: '湖南千金湘江药业股份有限公司',
    usage: '一次1粒，一日1次',
    warning: '孕妇禁用',
    expiry_date: '2027-10-15',
    composition: '缬沙坦',
    indications: '用于高血压',
    adverse_reactions: '面部潮红、头痛、心悸、踝部水肿等',
    contraindications: '对本品过敏者禁用，妊娠和哺乳期妇女禁用',
    drug_interactions: '与利尿剂合用降压作用增强',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '格列美脲片',
    manufacturer: '上海天赐福生物工程有限公司',
    usage: '一次1片，一日1次',
    warning: '对本品过敏者禁用，孕妇及哺乳期妇女禁用',
    expiry_date: '2027-11-20',
    composition: '格列美脲',
    indications: '用于2型糖尿病',
    adverse_reactions: '低血糖、恶心、呕吐等',
    contraindications: '对本品过敏者禁用，1型糖尿病患者禁用',
    drug_interactions: '与β-受体阻滞剂合用可能掩盖低血糖症状',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '阿卡波糖片',
    manufacturer: '拜耳医药保健有限公司',
    usage: '一次1片，一日3次',
    warning: '对本品过敏者禁用，孕妇及哺乳期妇女禁用',
    expiry_date: '2027-12-25',
    composition: '阿卡波糖',
    indications: '用于2型糖尿病',
    adverse_reactions: '腹胀、腹泻、腹痛等',
    contraindications: '对本品过敏者禁用，严重疝气患者禁用',
    drug_interactions: '与消胆胺合用可降低疗效',
    special_populations: '孕妇禁用，哺乳期妇女禁用，儿童不推荐使用'
  },
  {
    name: '双歧杆菌三联活菌胶囊',
    manufacturer: '上海上药信谊药厂有限公司',
    usage: '一次2粒，一日3次',
    warning: '对本品过敏者禁用',
    expiry_date: '2028-01-30',
    composition: '长型双歧杆菌、嗜酸乳杆菌、粪肠球菌',
    indications: '用于肠道菌群失调引起的腹泻、便秘',
    adverse_reactions: '偶见轻微胃肠道不适',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与抗生素合用需间隔2小时以上',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '盐酸西替利嗪片',
    manufacturer: '海南三叶制药厂有限公司',
    usage: '一次1片，一日1次',
    warning: '对本品过敏者禁用',
    expiry_date: '2028-02-10',
    composition: '盐酸西替利嗪',
    indications: '用于季节性或常年性过敏性鼻炎、慢性荨麻疹',
    adverse_reactions: '常见嗜睡、口干、乏力、头痛等',
    contraindications: '对本品过敏者、严重肾功能不全者禁用',
    drug_interactions: '与镇静催眠药合用可增强嗜睡作用',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  },
  {
    name: '地氯雷他定片',
    manufacturer: '常州方圆制药有限公司',
    usage: '一次1片，一日1次',
    warning: '对本品过敏者禁用',
    expiry_date: '2028-03-15',
    composition: '地氯雷他定',
    indications: '用于季节性或常年性过敏性鼻炎、慢性特发性荨麻疹',
    adverse_reactions: '偶见口干、头痛、乏力等',
    contraindications: '对本品过敏者禁用',
    drug_interactions: '与酮康唑、大环内酯类抗生素合用需谨慎',
    special_populations: '孕妇慎用，哺乳期妇女慎用，儿童减量使用'
  }
]

// 检查后端服务器是否可用（带缓存）
async function checkServerAvailable() {
  // 如果配置为不使用后端，直接返回 false
  if (!USE_BACKEND_SERVER) {
    console.log('已配置使用模拟数据模式')
    return false
  }
  
  // 检查缓存是否有效
  const now = Date.now()
  if (serverAvailableCache !== null && (now - lastCheckTime) < CACHE_DURATION) {
    console.log('使用缓存的服务器状态:', serverAvailableCache)
    return serverAvailableCache
  }
  
  try {
    console.log('检查后端服务器状态...')
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 3000)
    
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      signal: controller.signal
    })
    
    clearTimeout(timeoutId)
    serverAvailableCache = response.ok
    lastCheckTime = now
    console.log('后端服务器状态:', serverAvailableCache)
    return serverAvailableCache
  } catch (error) {
    console.log('后端服务器不可用，使用模拟数据')
    serverAvailableCache = false
    lastCheckTime = now
    return false
  }
}

// 初始化数据库
export async function initDatabase() {
  if (jsonDatabaseLoaded && healthDatabaseLoaded) {
    return true
  }
  
  try {
    console.log('正在加载内置药品数据库...')
    
    jsonDatabaseCache = medicineDatabase
    jsonDatabaseLoaded = true
    console.log(`内置数据库加载成功，共 ${medicineDatabase.length} 条数据`)
    
    if (!healthDatabaseLoaded) {
      console.log('正在加载健康数据库...')
      
      healthDatabaseCache = healthDatabase
      healthDatabaseLoaded = true
      console.log(`健康数据库加载成功，共 ${healthDatabaseCache.length} 条数据`)
    }
    
    return true
  } catch (error) {
    console.error('JSON数据库加载错误:', error)
    return false
  }
}

// 识别药品信息
export async function scanMedicine(base64Image) {
  const serverAvailable = await checkServerAvailable()
  
  if (serverAvailable) {
    try {
      const response = await fetch(`${API_BASE_URL}/ocr/enhanced`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ image: base64Image })
      })
      return await response.json()
    } catch (error) {
      console.error('扫描药品失败:', error)
      return { success: false, message: '扫描失败，请重试' }
    }
  } else {
    // H5环境下不使用模拟数据，直接返回失败
    const isH5 = typeof window !== 'undefined'
    
    if (isH5) {
      console.log('H5环境，后端服务器不可用，不使用模拟数据')
      return {
        success: false,
        message: '后端服务器不可用，请确保后端服务已启动（http://localhost:5000）'
      }
    }
    
    // 尝试使用数据库增强OCR结果
    const dbInitialized = await initDatabase()
    
    if (dbInitialized) {
      try {
        console.log('使用数据库增强OCR识别')
        
        // 模拟OCR识别结果
        const randomDrug = mockDrugDatabase[Math.floor(Math.random() * mockDrugDatabase.length)]
        const ocrText = `${randomDrug.name}\n${randomDrug.manufacturer}\n用法：${randomDrug.usage}\n有效期：${randomDrug.expiry_date}`
        
        // 使用数据库增强OCR结果
        const enhancedInfo = dbManager.enhanceOCRResult(ocrText, {
          name: randomDrug.name,
          manufacturer: randomDrug.manufacturer,
          usage: randomDrug.usage,
          warning: randomDrug.warning,
          expiry_date: randomDrug.expiry_date
        })
        
        return {
          success: true,
          ocr_text: ocrText,
          medicine_info: {
            ...enhancedInfo,
            date: new Date().toLocaleDateString()
          }
        }
      } catch (error) {
        console.error('数据库增强失败:', error)
      }
    }
    
    // 数据库不可用时，使用模拟数据
    try {
      await new Promise(resolve => setTimeout(resolve, 1000))
      const success = Math.random() > 0.3
      
      if (success) {
        const randomDrug = mockDrugDatabase[Math.floor(Math.random() * mockDrugDatabase.length)]
        return {
          success: true,
          ocr_text: `${randomDrug.name}\n${randomDrug.manufacturer}\n用法：${randomDrug.usage}\n有效期：${randomDrug.expiry_date}`,
          medicine_info: {
            ...randomDrug,
            date: new Date().toLocaleDateString()
          }
        }
      } else {
        return {
          success: false,
          message: '未能识别药品，请重试'
        }
      }
    } catch (error) {
      console.error('模拟扫描失败:', error)
      return { success: false, message: '扫描失败，请重试' }
    }
  }
}

// 老年人专用接口
export async function scanForElderly(base64Image) {
  console.log('scanForElderly 被调用，图片长度:', base64Image?.length)
  const serverAvailable = await checkServerAvailable()
  console.log('服务器可用状态:', serverAvailable)
  
  if (serverAvailable) {
    try {
      console.log('尝试连接后端服务器')
      const response = await fetch(`${API_BASE_URL}/elderly/scan`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ image: base64Image })
      })
      const result = await response.json()
      console.log('后端服务器返回结果:', result)
      return result
    } catch (error) {
      console.error('老年人扫描失败:', error)
      return { success: false, message: `扫描失败：${error.message || '网络错误'}` }
    }
  } else {
    // 拍照识别只调用后端API，不调用数据库
    console.log('后端服务器不可用，返回失败状态')
    
    return {
      success: false,
      message: '后端服务器不可用，请检查网络连接'
    }
  }
}

// 拍摄说明书识别接口
export async function scanInstruction(base64Image) {
  console.log('scanInstruction 被调用，图片长度:', base64Image?.length)
  
  const serverAvailable = await checkServerAvailable()
  
  if (serverAvailable) {
    try {
      console.log('调用后端说明书识别接口...')
      const response = await fetch(`${API_BASE_URL}/ocr/enhanced_with_db`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ image: base64Image })
      })
      const result = await response.json()
      console.log('说明书识别结果:', result)
      return result
    } catch (error) {
      console.error('说明书识别失败:', error)
      return { success: false, message: `识别失败：${error.message || '网络错误'}` }
    }
  }
  
  console.log('后端服务器不可用，使用本地数据库')
  
  const dbInitialized = await initDatabase()
  
  if (dbInitialized) {
    try {
      console.log('使用数据库进行识别')
      
      const allDrugs = dbManager.getAllDrugs()
      const randomDrug = allDrugs[Math.floor(Math.random() * allDrugs.length)]
      
      console.log('随机选择的药品:', randomDrug)
      
      await new Promise(resolve => setTimeout(resolve, 800))
      
      return {
        success: true,
        ocr_text: `${randomDrug.name}\n${randomDrug.manufacturer}\n用法：${randomDrug.usage}\n有效期：${randomDrug.expiry_date}`,
        medicine_info: randomDrug
      }
    } catch (error) {
      console.error('数据库识别失败:', error)
    }
  }
  
  console.log('数据库不可用，使用模拟数据')
  await new Promise(resolve => setTimeout(resolve, 800))
  
  const randomDrug = mockDrugDatabase[Math.floor(Math.random() * mockDrugDatabase.length)]
  
  return {
    success: true,
    ocr_text: `${randomDrug.name}\n${randomDrug.manufacturer}\n用法：${randomDrug.usage}\n有效期：${randomDrug.expiry_date}`,
    medicine_info: randomDrug
  }
}

// 设置用药提醒
export async function setReminder(medicineName, dosage, frequency, times) {
  const serverAvailable = await checkServerAvailable()
  
  if (serverAvailable) {
    try {
      // 使用用户记录添加接口
      const response = await fetch(`${API_BASE_URL}/user/current_user/record/add`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          medicine_name: medicineName,
          dosage: dosage,
          frequency: frequency,
          times: times.map(time => `${time.hour.padStart(2, '0')}:${time.minute.padStart(2, '0')}`),
          type: 'reminder'
        })
      })
      return await response.json()
    } catch (error) {
      console.error('设置提醒失败:', error)
      return { success: false, message: '设置失败，请重试' }
    }
  } else {
    // 使用本地存储
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      const reminders = uni.getStorageSync('reminders') || []
      const existingIndex = reminders.findIndex(r => r.name === medicineName)
      
      const newReminder = {
        id: Date.now().toString(),
        name: medicineName,
        dosage: dosage,
        frequency: frequency,
        times: times || [],
        createdAt: new Date().toLocaleString()
      }
      
      if (existingIndex !== -1) {
        reminders[existingIndex] = newReminder
      } else {
        reminders.unshift(newReminder)
      }
      
      uni.setStorageSync('reminders', reminders)
      
      return {
        success: true,
        message: '提醒设置成功',
        data: newReminder
      }
    } catch (error) {
      console.error('设置提醒失败:', error)
      return { success: false, message: '设置失败，请重试' }
    }
  }
}

// 获取所有提醒
export async function getReminders() {
  const serverAvailable = await checkServerAvailable()
  
  if (serverAvailable) {
    try {
      // 使用用户历史记录接口
      const response = await fetch(`${API_BASE_URL}/user/current_user/history`, {
        method: 'GET',
        headers: {'Content-Type': 'application/json'}
      })
      return await response.json()
    } catch (error) {
      console.error('获取提醒失败:', error)
      return { success: false, message: '获取失败，请重试' }
    }
  } else {
    // 使用本地存储
    try {
      const reminders = uni.getStorageSync('reminders') || []
      return {
        success: true,
        data: reminders
      }
    } catch (error) {
      console.error('获取提醒失败:', error)
      return { success: false, message: '获取失败，请重试' }
    }
  }
}

// 根据ISBN获取药品详情
export async function getDrugDetail(isbn) {
  const serverAvailable = await checkServerAvailable()
  
  if (serverAvailable) {
    try {
      const response = await fetch(`${API_BASE_URL}/medicine/detail/${isbn}`, {
        method: 'GET',
        headers: {'Content-Type': 'application/json'}
      })
      return await response.json()
    } catch (error) {
      console.error('获取药品详情失败:', error)
      return { success: false, message: '获取失败，请重试' }
    }
  } else {
    // 尝试使用数据库
    const dbInitialized = await initDatabase()
    
    if (dbInitialized) {
      try {
        const drug = dbManager.getDrugByISBN(isbn)
        if (drug) {
          return { success: true, data: drug }
        }
      } catch (error) {
        console.error('数据库查询失败:', error)
      }
    }
    
    return { success: false, message: '未找到该药品' }
  }
}

// 用户注册/登录
export async function registerUser(userData) {
  const serverAvailable = await checkServerAvailable()
  
  if (serverAvailable) {
    try {
      const response = await fetch(`${API_BASE_URL}/user/register`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(userData)
      })
      return await response.json()
    } catch (error) {
      console.error('用户注册失败:', error)
      return { success: false, message: '注册失败，请重试' }
    }
  } else {
    // 使用本地存储
    try {
      const users = uni.getStorageSync('users') || []
      const existingUser = users.find(u => u.username === userData.username)
      
      if (existingUser) {
        return { success: false, message: '用户名已存在' }
      }
      
      const newUser = {
        id: Date.now().toString(),
        ...userData,
        createdAt: new Date().toISOString()
      }
      
      users.push(newUser)
      uni.setStorageSync('users', users)
      
      return { success: true, data: newUser }
    } catch (error) {
      console.error('本地注册失败:', error)
      return { success: false, message: '注册失败，请重试' }
    }
  }
}

// 导出用户数据
export async function exportUserData(userId) {
  const serverAvailable = await checkServerAvailable()
  
  if (serverAvailable) {
    try {
      const response = await fetch(`${API_BASE_URL}/export/user/${userId}`, {
        method: 'GET',
        headers: {'Content-Type': 'application/json'}
      })
      return await response.json()
    } catch (error) {
      console.error('导出用户数据失败:', error)
      return { success: false, message: '导出失败，请重试' }
    }
  } else {
    // 使用本地存储
    try {
      const reminders = uni.getStorageSync('reminders') || []
      const recentDrugs = uni.getStorageSync('recentDrugs') || []
      
      const userData = {
        userId,
        reminders,
        recentDrugs,
        exportDate: new Date().toISOString()
      }
      
      return { success: true, data: userData }
    } catch (error) {
      console.error('本地导出失败:', error)
      return { success: false, message: '导出失败，请重试' }
    }
  }
}

// 获取数据库统计信息
export async function getDatabaseStats() {
  const serverAvailable = await checkServerAvailable()
  
  if (serverAvailable) {
    try {
      const response = await fetch(`${API_BASE_URL}/stats/database`, {
        method: 'GET',
        headers: {'Content-Type': 'application/json'}
      })
      return await response.json()
    } catch (error) {
      console.error('获取数据库统计失败:', error)
      return { success: false, message: '获取失败，请重试' }
    }
  } else {
    // 使用本地数据库
    const dbInitialized = await initDatabase()
    
    if (dbInitialized) {
      try {
        const allDrugs = dbManager.getAllDrugs()
        const stats = {
          totalDrugs: allDrugs.length,
          databaseName: dbManager.currentDbFile || 'local',
          lastUpdated: new Date().toISOString()
        }
        
        return { success: true, data: stats }
      } catch (error) {
        console.error('获取本地统计失败:', error)
      }
    }
    
    return { success: false, message: '获取统计信息失败' }
  }
}

// 获取用户统计信息
export async function getUserStats(userId) {
  const serverAvailable = await checkServerAvailable()
  
  if (serverAvailable) {
    try {
      const response = await fetch(`${API_BASE_URL}/stats/user/${userId}`, {
        method: 'GET',
        headers: {'Content-Type': 'application/json'}
      })
      return await response.json()
    } catch (error) {
      console.error('获取用户统计失败:', error)
      return { success: false, message: '获取失败，请重试' }
    }
  } else {
    // 使用本地存储
    try {
      const reminders = uni.getStorageSync('reminders') || []
      const recentDrugs = uni.getStorageSync('recentDrugs') || []
      
      const stats = {
        userId,
        totalReminders: reminders.length,
        totalRecentDrugs: recentDrugs.length,
        lastUpdated: new Date().toISOString()
      }
      
      return { success: true, data: stats }
    } catch (error) {
      console.error('获取本地统计失败:', error)
      return { success: false, message: '获取统计信息失败' }
    }
  }
}

// 测试环境变量
export async function getDebugEnv() {
  const serverAvailable = await checkServerAvailable()
  
  if (serverAvailable) {
    try {
      const response = await fetch(`${API_BASE_URL}/debug/env`, {
        method: 'GET',
        headers: {'Content-Type': 'application/json'}
      })
      return await response.json()
    } catch (error) {
      console.error('获取环境变量失败:', error)
      return { success: false, message: '获取失败，请重试' }
    }
  } else {
    return { 
      success: false, 
      message: '后端服务器不可用',
      env: {
        NODE_ENV: process.env.NODE_ENV || 'development',
        USE_BACKEND_SERVER: USE_BACKEND_SERVER,
        USE_DATABASE: USE_DATABASE
      }
    }
  }
}

// 根据药品名称搜索药品信息
export async function searchDrug(keyword, searchType = 'name') {
  const dbInitialized = await initDatabase()
  
  if (dbInitialized && jsonDatabaseCache) {
    try {
      let results = []
      
      if (searchType === 'name') {
        results = jsonDatabaseCache.filter(drug => 
          drug.name && drug.name.includes(keyword)
        )
      } else if (searchType === 'manufacturer') {
        results = jsonDatabaseCache.filter(drug => 
          drug.manyfacturer && drug.manyfacturer.includes(keyword)
        )
      } else {
        results = jsonDatabaseCache.filter(drug => 
          (drug.name && drug.name.includes(keyword)) ||
          (drug.manyfacturer && drug.manyfacturer.includes(keyword))
        )
      }
      
      if (results.length > 0) {
        const formattedResults = results.slice(0, 20).map(drug => ({
          name: drug.name,
          isbn: drug.isbn,
          manufacturer: drug.manyfacturer,
          standard_codes: drug.standard_code ? drug.standard_code.split('；') : [],
          match_type: searchType,
          usage: '请参考药品说明书',
          warning: '请参考药品说明书',
          composition: '请参考药品说明书',
          indications: '请参考药品说明书',
          side_effects: '请参考药品说明书',
          expiry_date: '请参考药品说明书'
        }))
        
        return {
          success: true,
          data: formattedResults
        }
      }
    } catch (error) {
      console.error('JSON数据库搜索失败:', error)
    }
  }
  
  try {
    await new Promise(resolve => setTimeout(resolve, 200))
    
    let results = []
    
    if (searchType === 'name') {
      results = mockDrugDatabase.filter(drug => 
        drug.name.toLowerCase().includes(keyword.toLowerCase())
      )
    } else if (searchType === 'manufacturer') {
      results = mockDrugDatabase.filter(drug => 
        drug.manufacturer.toLowerCase().includes(keyword.toLowerCase())
      )
    } else {
      results = mockDrugDatabase.filter(drug => 
        drug.name.toLowerCase().includes(keyword.toLowerCase()) ||
        drug.manufacturer.toLowerCase().includes(keyword.toLowerCase())
      )
    }
    
    return {
      success: true,
      data: results
    }
  } catch (error) {
    console.error('搜索药品失败:', error)
    return { success: false, message: '搜索失败，请重试' }
  }
}

// 根据药品名称获取详细信息
export async function getDrugInfo(drugName) {
  console.log('获取药品信息:', drugName)
  
  const dbInitialized = await initDatabase()
  
  if (dbInitialized && healthDatabaseCache) {
    const healthDrug = healthDatabaseCache.find(d => d.name === drugName)
    if (healthDrug) {
      console.log('从health.json找到药品:', healthDrug)
      return {
        success: true,
        data: healthDrug
      }
    }
  }
  
  const mockDrug = mockDrugDatabase.find(d => d.name === drugName)
  if (mockDrug) {
    console.log('从模拟数据找到药品:', mockDrug)
    return {
      success: true,
      data: mockDrug
    }
  }
  
  console.log('未找到该药品')
  return {
    success: false,
    message: '未找到该药品'
  }
}

// 获取药品安全指引
export async function getSafetyGuidelines(drugName) {
  const serverAvailable = await checkServerAvailable()
  
  if (serverAvailable) {
    try {
      const response = await fetch(`${API_BASE_URL}/drug/safety`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ drug_name: drugName })
      })
      return await response.json()
    } catch (error) {
      console.error('获取安全指引失败:', error)
      return { success: false, message: '获取失败，请重试' }
    }
  } else {
    // 使用模拟数据
    try {
      const drug = mockDrugDatabase.find(d => d.name === drugName)
      const mockGuidelines = {
        forbiddenFoods: [
          { name: '酒类', icon: '🍺', reason: '可能加重肝脏负担' },
          { name: '辛辣食物', icon: '🌶️', reason: '可能刺激胃肠道' },
          { name: '生冷食物', icon: '🥶', reason: '可能影响药效' }
        ],
        drugInteractions: [
          { name: '阿司匹林', effect: '可能增加出血风险' },
          { name: '华法林', effect: '可能影响抗凝效果' }
        ],
        specialPopulations: [
          { group: '孕妇', warning: '慎用，请咨询医生' },
          { group: '儿童', warning: '减量使用' },
          { group: '老年人', warning: '注意肝肾功能' }
        ]
      }
      
      // 如果找到药品，使用药品的具体信息
      if (drug) {
        if (drug.drug_interactions) {
          mockGuidelines.drugInteractions = [{ name: '其他药物', effect: drug.drug_interactions }]
        }
        if (drug.special_populations) {
          mockGuidelines.specialPopulations = [{ group: '特殊人群', warning: drug.special_populations }]
        }
      }
      
      return {
        success: true,
        data: mockGuidelines
      }
    } catch (error) {
      console.error('获取安全指引失败:', error)
      return { success: false, message: '获取失败，请重试' }
    }
  }
}
