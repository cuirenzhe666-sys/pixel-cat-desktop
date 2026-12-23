// Original, short dialogue. Lines are written for this project.
const voices = {
  white: ['白猫巡逻中，今天的窗边很安全。','我在等一束刚刚好的阳光。','摸摸耳朵也可以，尾巴要保密哦。','桌面这么大，够我探险啦。'],
  black: ['夜色再深，我也能找到路。','黑猫的脚步，连影子都听不见。','让我安静地守着这片桌面吧。','刚才那道光，像一颗小星星。'],
  orange: ['橘猫补给站营业啦，今天有小鱼吗？','晒太阳可是我的拿手好戏。','肚子圆一点，幸福就多一点。','我闻到了点心的味道！'],
  cosmic: ['我把银河的碎光藏在尾巴里。','今天的星图上，有一颗新星。','要一起数数宇宙里的萤火吗？','星紫猫正在校准星光。'],
  dog: ['奶油犬报到！要一起去散步吗？','我闻到了新冒险的味道。','摇尾巴是我的欢迎方式！','我会守好你的桌面基地。'],
  bunny: ['云朵兔轻轻落地啦。','我的长耳朵听见了风。','跳过这片云，就能看见好心情。','要不要一起吃一根想象中的胡萝卜？'],
  fox: ['赤狐发现了一条新的小路。','尾巴上的晚霞还没有散呢。','悄悄跟上我，去找宝藏。','我听见了远处的脚步声。'],
  owl: ['林间猫头鹰正在认真观察。','嗯，今天的桌面值得记进笔记。','夜里的故事，留给我慢慢讲。','听见了吗？风在翻书。'],
  dragon: ['薄荷龙的小翅膀准备好了！','我把一阵清凉的风带来了。','虽然我会飞，也喜欢陪你散步。','龙的宝藏就是快乐呀。']
};
const featured = {
  1: ['妙蛙种子的背上，今天也有阳光。','种子会慢慢长大，我们也慢慢来。'],
  4: ['小火龙的尾巴还亮着呢！','这团小火焰，送给你一点暖意。'],
  7: ['杰尼龟想找一片清凉的水。','龟壳很结实，放心交给我吧。'],
  25: ['皮卡丘的电力满满！','耳朵一动，脸颊就有小火花。'],
  39: ['胖丁想给你唱一首轻轻的歌。'],
  52: ['喵喵今天也发现了一枚闪亮硬币。'],
  54: ['可达鸭先歇一会儿，脑袋里在想什么呢？'],
  133: ['伊布还在想，未来会变成什么样。'],
  143: ['卡比兽闻到了午睡和点心的味道。'],
  150: ['超梦正在思考自己的旅程。'],
  151: ['梦幻悄悄飞过，留下了一点好奇。'],
  175: ['波克比把小小的幸福送给你。'],
  448: ['路卡利欧感受到了平静的波导。'],
  658: ['甲贺忍蛙的脚步又轻又快。'],
  700: ['仙子伊布的缎带轻轻摇摆。'],
  999: ['索财灵正在留意闪亮的硬币。']
};
const elements = {
  '一般': '平平常常的一天，也能发现惊喜。',
  '格斗': '先热热身，再练习一下招式。',
  '飞行': '抬头看看，今天的风很适合飞翔。',
  '毒': '我的气息有点特别，保持一点距离哦。',
  '地面': '脚下的土地告诉我，这里很安稳。',
  '岩石': '石头里的纹路，藏着很久以前的故事。',
  '虫': '小小的叶片下面，住着好多故事。',
  '幽灵': '嘘，影子里藏着一点神秘。',
  '钢': '叮当，今天的金属光泽很漂亮。',
  '火': '给你一点暖暖的火光。',
  '水': '像水一样，慢慢流向新的地方。',
  '草': '有阳光和微风的地方，就很舒服。',
  '电': '电力充足，准备好闪亮一下！',
  '超能力': '我感受到了周围细微的波动。',
  '冰': '一片小小的冰晶，送给你清凉。',
  '龙': '龙的旅程才刚刚开始。',
  '恶': '我正在观察，哪里藏着有趣的秘密。',
  '妖精': '悄悄送你一小撮好运。'
};
export function makeDialogue(skin, name, types = [], action = 'idle', random = Math.random, previous = '') {
  const pick = list => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
  let lines = voices[skin];
  if (!lines) {
    const id = Number(String(skin).slice(8));
    lines = [...(featured[id] || [])];
    for (const type of types) if (elements[type]) lines.push(name + '说，' + elements[type]);
    if (!lines.length) lines.push(name + '来陪你散步啦。');
  }
  const context = {
    sleep: '我先眯一会儿，等会儿见。', eat: '补充一点能量，真满足。',
    play: '来玩一会儿吧！', wave: '嗨，向你打个招呼！', curious: '咦，那边有什么？'
  };
  const pool = context[action] && random() < 0.25 ? [name + '：' + context[action]] : lines;
  return pick(pool.filter(line => line !== previous).length ? pool.filter(line => line !== previous) : pool);
}

const invitations = {
  white: '一起巡逻好吗，', black: '要一起探索影子吗，', orange: '一起找点心吧，',
  cosmic: '一起数星星吧，', dog: '一起散步吧，', bunny: '一起跳跃吧，',
  fox: '一起寻宝吧，', owl: '一起观察远方吧，', dragon: '一起兜兜风吧，'
};
export function makeSocialDialogue(skin, name, other, types = [], reply = false) {
  if (reply) return '好呀，' + name + '，我来啦！';
  if (invitations[skin]) return invitations[skin] + other + '！';
  const activity = types.includes('飞行') ? '一起飞一会儿吧' :
    types.includes('水') ? '一起去找水花吧' : types.includes('电') ? '一起闪亮一下吧' :
    types.includes('火') ? '一起暖暖身吧' : '一起探险吧';
  return other + '，' + name + '想和你' + activity + '！';
}
