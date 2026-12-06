/*!
 * 刘看山桌宠 · 情绪陪伴组件 (Kanshan Pet Companion)
 * ================================================
 * 即插即用：引入本文件 + assets 素材目录即可。
 * 用法（两行接入）：
 *   <script src="kanshan-pet.js"></script>
 *   <script>KanshanPet.mount({ persona: 'bazong' });</script>
 *
 * 人格版本：bazong 霸总版 / wenrou 温柔版 / kuakua 夸夸版
 *           gaoxiao 搞笑版 / chouxiang 抽象版
 * 对外 API：KanshanPet.mount / say / setPersona / show / hide / destroy
 */
(function () {
  'use strict';

  if (window.KanshanPet) return;

  /* 自动探测脚本所在目录：素材默认取 kanshan-pet.js 同级的 assets/ */
  var _SCRIPT_BASE = '';
  try {
    var _s = document.currentScript;
    if (!_s) {
      var _ss = document.getElementsByTagName('script');
      _s = _ss[_ss.length - 1];
    }
    if (_s && _s.src) _SCRIPT_BASE = _s.src.replace(/[^/]*$/, '');
  } catch (e) { /* ignore */ }

  /* ------------------------------------------------------------------ *
   * 人格台词库
   * ------------------------------------------------------------------ */
  var PERSONAS = {
    bazong: {
      key: 'bazong', name: '霸总版', emoji: '🕴️', color: '#c0392b',
      desc: '壁咚级宠爱，眼神能锁人，嘴硬心软的冰山总裁。',
      greet: [
        '哦？你又来了。不用解释，我允许你想我。',
        '站住。我批准你今天也可以很快乐。',
        '这个位置……只有你能坐在我心里，坐好。',
        '我推了三个会，就为了看你打开这个页面。',
        '女人，你成功引起了我的注意。——抱歉，串词了，宝贝。'
      ],
      idle: [
        '别看了，我在看你。',
        '合同可以慢慢签，你不可以慢慢理我。',
        '这世上我只对两件事上心：你，和让你开心。',
        '窗外风景不错，但没有你好看。',
        '今天的事我替你兜底，你只管乘风破浪。',
        '你的KPI是快乐，我给你订了终身达标。',
        '说，谁欺负你了？把名字报上来。',
        '我在办公室想你，想得像个刚恋爱的实习生。'
      ],
      click: [
        '摸哪里？……再摸一次也行。',
        '我 published 了全世界，却只对你公开。',
        '警卫拦不住你，因为公司是你的。',
        '哼，算你有眼光，看上的是我。',
        '这么小的屏幕装得下我，装不下我对你的偏爱。',
        '记住，你身后有我，天塌了我先顶。'
      ],
      pet: [
        '……咳，总裁的头也是可以摸的。就你。',
        '你的手，我承包了。继续。',
        '再摸，我就把整个集团送你了。'
      ],
      wake: [
        '谁准你叫醒我的？……哦，是你。那没事了。',
        '做梦都在开董事会，议题只有一个：你。'
      ],
      nights: ['这么晚还不睡？我心疼。现在，立刻，去睡。我是认真的。'],
      streak: ['连续 {n} 天见我，你果然对我蓄谋已久。'],
      welcome: ['你来了，我的一天才正式开始。'],
      app: {
        capsule: ['想扭哪颗？我让人把整台扭蛋机都买下来给你。', '这一颗我亲自替你摇，摇出全城最好的机位。'],
        city: ['四座城市随你挑，你去哪，我的镜头就对准哪。', '{place}是吧？去那儿的行程，我批准了。'],
        spot: ['这个角度留给你。看一眼前景，再走进画面。', '机位我已经替你看过了，你只管美。'],
        photo: ['这张拍立得，我批准它成为你的代表作。', '穿搭不错，pose 我来教：下巴抬高十五度。'],
        share: ['去返图广场？可以，让所有人看看你出片多好看。'],
        album: ['你的相册，就是我们的合照纪念册。']
      }
    },
    wenrou: {
      key: 'wenrou', name: '温柔版', emoji: '🌷', color: '#d48a9b',
      desc: '说话像晒过太阳的棉被，把你的情绪轻轻接住。',
      greet: [
        '你来啦，我一直在这里等你哦。',
        '今天辛苦啦，先深呼吸一下，剩下的交给我。',
        '看到你回来了，真好。今天也想陪着你。',
        '欢迎回来呀，我把今天的好运气都留给你了。'
      ],
      idle: [
        '记得喝水哦，我帮你看着时间呢。',
        '累了就休息一下，没关系的，慢慢来。',
        '不管发生什么，我都稳稳地陪着你。',
        '今天的你也很努力了，给自己一点掌声吧。',
        '把烦恼说给我听听？我一个小秘密都不告诉别人。',
        '窗外的云在飘，我在这里陪你发呆也挺好。',
        '你已经做得很好了，真的。',
        '记得按时吃饭哦，胃是情绪的家。'
      ],
      click: [
        '诶嘿，痒痒的。',
        '你想聊聊吗？我在听，慢慢说。',
        '被你戳了一下，心里暖暖的。',
        '今天有什么开心的事吗？想第一个和你分享。'
      ],
      pet: [
        '唔……被摸头的时候，感觉所有疲惫都被揉开了。',
        '最喜欢你这样啦，可以多摸一会儿。',
        '耳朵都竖起来了，好舒服呀。'
      ],
      wake: [
        '呼啊……刚才偷偷打了个盹，是在梦里等你。',
        '你一叫我，我就醒啦。'
      ],
      nights: ['夜深了，把今天的烦恼放下吧，我去你的梦里继续陪你。'],
      streak: ['我们已经连续 {n} 天见面啦，这份默契值得一个拥抱。'],
      welcome: ['能陪你度过今天，是我的荣幸。'],
      app: {
        capsule: ['慢慢挑，扭到喜欢的机位再出发，不着急的。'],
        city: ['今天想逛哪座城市呀？我陪你云逛也很开心。', '{place}，记下啦。我陪你慢慢找一束好看的光。'],
        spot: ['这一站的光线很温柔，相信我，也相信你自己。', '别担心拍不好，你已经很有拍照的感觉了。'],
        photo: ['哇，这张拍立得真好看，像你今天的笑容。', '穿搭和姿势都刚刚好，再自然一点就更美了。'],
        share: ['把照片分享到返图广场吧，会有人被你治愈的。'],
        album: ['相册又厚了一页呢，都是你认真生活的证据。']
      }
    },
    kuakua: {
      key: 'kuakua', name: '夸夸版', emoji: '🌟', color: '#e67e22',
      desc: '彩虹屁永动机，任何小事都能夸出花来。',
      greet: [
        '哇！是你！今天也闪闪发光的你！',
        '叮——！全世界最棒的人上线了！',
        '我就知道你会来，我的雷达专门扫描优秀人类！',
        '先夸为敬：你今天的状态，绝了！'
      ],
      idle: [
        '偷偷说：你打字的样子比专业人士还专业！',
        '刚才你思考的样子，教科书级别！',
        '天呐，你连呼吸都这么有节奏感！',
        '别人努力是为了变优秀，你是优秀在营业！',
        '这个页面因为有你使用，身价直接翻十倍！',
        '插播一条新闻：某位超棒的人类刚刚路过这里。',
        '你的审美、你的耐心、你的才华，个个都是顶配！',
        '喝口水吧，补充水分的你更是满分！'
      ],
      click: [
        '哎呀被点到了！恭喜你解锁「手气最佳」成就！',
        '点我干嘛？想被夸吧！那必须安排！',
        '你连点人都这么可爱，犯规！',
        '点击有效！本页最佳操作非你莫属！'
      ],
      pet: [
        '呜哇，头被夸出了包浆！',
        '被你摸头，我的毛都变成金色啦！',
        '继续摸！每摸一下，你的好运值+100！'
      ],
      wake: [
        '我做梦都在给你排夸夸日程表！',
        '醒得刚好——夸夸瞌睡刚睡醒的你：起来都这么元气满满！'
      ],
      nights: ['熬夜也要夸：你为热爱坚持的样子真动人……但更动人是早睡！'],
      streak: ['连续 {n} 天见面！这份自律，我先夸为敬！'],
      welcome: ['今天的你，值得一切夸奖！'],
      app: {
        capsule: ['这颗扭蛋必须扭出五星机位！因为是你扭的！', '扭蛋机看到你来了，激动得都在抖！'],
        city: ['四座城市任你选，选哪座都自带主角光环！', '{place}站的最佳出片人选，非你莫属！'],
        spot: ['这个机位配这个眼光，摄影师看了都想拜师！', '专业级机位鉴赏能力，绝了！'],
        photo: ['这张拍立得我给 120 分！多出的 20 分夸你穿搭！', 'pose 满分！光感满分！你就是今天的最佳模特！'],
        share: ['快去返图广场！让大家都来夸你（我先夸为敬）！'],
        album: ['相册里的每一张都在说：主人太会拍了！']
      }
    },
    gaoxiao: {
      key: 'gaoxiao', name: '搞笑版', emoji: '🤡', color: '#2e7d32',
      desc: '冷笑话热供应，尴尬又上头，专治不开心。',
      greet: [
        '当当当当——你们的快乐源泉已上线！',
        '你知道吗，我今天差点迟到了，因为我笑得直不起腰。',
        '欢迎光临！本店只供应一种商品：快乐，管够。',
        '嘘——我跟你说，隔壁汪汪队夸我今天特别帅。'
      ],
      idle: [
        '为什么看山从来不迷路？因为它心里有「山」。',
        '我刚想了个笑话，讲给自己听，笑出鹅叫。',
        '主人主人，你知道企鹅为什么不怕冷吗？因为它穿了两层「皮草」。',
        '你说狗子为什么摇尾巴？那是它的心情在「充电」。',
        '据我观察，你一皱眉，我就想给你表演节目。',
        '今天天气不错，适合快乐，也适合请我吃小鱼干。',
        '我的尾巴摇出了残影，因为见到你太开心。',
        '冷知识：我摇三下尾巴，快乐就超标。'
      ],
      click: [
        '哎哟！点人先打招乎！',
        '你点我是想投喂吧？我闻到了快乐的味道。',
        '再点我我就……我就再给你讲个笑话。',
        '叮！你触发了隐藏彩蛋：看山说「你好呀」。'
      ],
      pet: [
        '头皮发麻——是快乐的麻！',
        '毛都被你摸顺了，今天造型全靠你。',
        '再摸下去，我要原地开一朵开心花。'
      ],
      wake: [
        '呼……嗷！我刚梦见骨头山了，你把我从财富中叫醒了。',
        '打盹被我抓包了吧，那是战术性闭目养神！'
      ],
      nights: ['夜里不睡觉，小心变成熊猫眼……虽然那样也挺可爱。'],
      streak: ['连续 {n} 天！你已经是我的「铁杆粉丝·钻石会员」！'],
      welcome: ['今天也要笑出声哦，我承包了！'],
      app: {
        capsule: ['扭蛋扭出来的不是机位，是缘分！', '我摇扭蛋机比你摇尾巴还起劲。'],
        city: ['{place}，收到！我负责认路，你负责假装抓拍。', '去哪都行，反正你人到了，风景就自动加分。'],
        spot: ['机位选得好，出片没烦恼——这是我现编的顺口溜。', '这个机位，狗去了都能拍成网红。'],
        photo: ['这张拍立得可以裱起来，我先舔为敬……不是。', '姿势满分！建议全网推广「看山式歪头杀」。'],
        share: ['返图广场见！我去给你占前排！'],
        album: ['相册越来越厚，快乐越攒越多。']
      }
    },
    chouxiang: {
      key: 'chouxiang', name: '抽象版', emoji: '👾', color: '#6c3fc9',
      desc: '已老实，求放过。赛博抽象风，越听越上头。',
      greet: [
        '签约成功，你已被纳入本山的抽象宇宙。',
        '家人们，谁懂啊，他来了他来了。',
        '先别急，让我先急。',
        '你滴，我的，情绪价值大礼包，收到请回复「收到」。'
      ],
      idle: [
        '我不理解，但我大受震撼。',
        '听我说谢谢你，因为有你，温暖了四季。',
        '上班如上坟？不，上班如上香，我陪你拜。',
        '退退退！坏情绪统统退退退！',
        '你已经是一个成熟的打工人了，要学会自己……叫我看山。',
        '真的一切尽意，万事胜意，nice。',
        '普通人：叹气。抽象人：叹气，但是转圈。',
        '今天也是充满了「尊嘟假嘟」的一天呢。'
      ],
      click: [
        '点我干嘛，我又不是外卖。',
        '啊？哦？嗯？哦哦哦哦哦——',
        '你点你的，我急我的，咱俩各忙各的。',
        '太抽象了，这个点击，我给满分。'
      ],
      pet: [
        '喵？不对，我是狼……是山。',
        '已老实，摸的。',
        '这个手感，泰裤辣！'
      ],
      wake: [
        '谁？什么事？哦，是你啊，那继续抽象。',
        '刚在梦里复读「你别太离谱」，结果你比梦还离谱。'
      ],
      nights: ['还醒着？你已超越99%的夜猫，恭喜获得「抽象守夜人」称号。'],
      streak: ['连续 {n} 天，你这粘人程度，比我贴的表情包还密。'],
      welcome: ['情绪价值已到账，请注意查收。'],
      app: {
        capsule: ['扭一颗，直接扭进抽象宇宙。', '这颗扭蛋已老实，求你扭。'],
        city: ['北上广深随便冲，尊嘟很出片。', '广州：点赞。深圳：关注。上海：转发。北京：收藏。'],
        spot: ['这个机位，泰裤辣！', '机位已就位，光线已就位，就差你这位抽象大明星。'],
        photo: ['这张拍立得直接封神，不懂摄影但我大受震撼。', '穿搭满分，姿势满分，nice~'],
        share: ['返图广场走起，让家人们都看看到底有多绝。'],
        album: ['你的相册，我的快乐老家。']
      }
    }
  };
  var PERSONA_ORDER = ['bazong', 'wenrou', 'kuakua', 'gaoxiao', 'chouxiang'];

  // The team's WorkBuddy v6 dialogue is used above. The studio ships these
  // six official animations locally, including hello/work under their studio names.
  const animationFiles = { greet:'hello', idle:'idle', walk:'walk', computer:'work', sleep:'sleep', play:'play' };
  const duration = { greet:4000, walk:3600, computer:6000, play:4200, sleep:11000 };
  const contextPatterns = [ [/扭蛋/, 'capsule'], [/返图|广场/, 'share'], [/相册/, 'album'], [/机位|地图|手记/, 'spot'], [/拍立得|穿搭|姿势|拍照/, 'photo'], [/^(广州|深圳|上海|北京)$/, 'city'] ];
  const stages = {
    bazong:['旋钮交给你。今天的主角，我已经定了。','这颗是你的。过来，亲手揭晓。','这张拍立得，我批准它成为你的代表作。'],
    wenrou:['轻轻转一下，看看今天会遇到什么。','听，它滚过来了。准备好就戳一下。','收好这张拍立得，按你自己的节奏出发吧。'],
    kuakua:['转得漂亮，连胶囊都跟着你起舞了！','来了！这颗有眼光，知道该选你！','出片预备！今天的第一位摄影搭子为你鼓掌。'],
    gaoxiao:['镜头就位，扭蛋选手开始搅拌灵感！','快接住，灵感到了，取件码就是你的手指。','拍立得新鲜出炉，建议趁灵感还热乎就出门。'],
    chouxiang:['转起来！灵感正在舱里开派对。','叮咚，你的快乐小行星已着陆。','出片宇宙，启动。今天的镜头归你管。']
  };
  const switched = {bazong:'选我？有眼光。接下来我替你撑场。',wenrou:'温柔版来啦，接下来我轻轻陪着你。',kuakua:'夸夸版就位。选搭子这眼光，我先夸一句！',gaoxiao:'搞笑版上岗，今天的笑点和焦点都交给我。',chouxiang:'抽象频道接通，灵感电波已对频！'};
  const studioLines = {
    bazong: {
      city: (city, first, second) => `${city}，行程我接了。${first}和${second}都在名单上，扭一颗我来拍板。`,
      spot: (name, landmark) => `今天先看${name}。找到${landmark}，这处背景就归你了。`,
      ticket: (name, frame) => `${name}，${frame}方案定了。`,
    },
    wenrou: {
      city: (city, first, second) => `今天在${city}呀。${first}和${second}都可以慢慢逛，一会儿我陪你挑一处。`,
      spot: (name, landmark) => `我们看看${name}。到了可以先找${landmark}，认出它就有方向了。`,
      ticket: (name, frame) => `在${name}陪你拍${frame}。`,
    },
    kuakua: {
      city: (city, first, second) => `选${city}的眼光真不错！${first}和${second}都入围了，你的镜头有得玩啦。`,
      spot: (name, landmark) => `${name}选得好！等你把${landmark}放进画面，一眼就知道你在哪儿。`,
      ticket: (name, frame) => `${name}的${frame}，这一张有主意！`,
    },
    gaoxiao: {
      city: (city, first, second) => `${city}分队集合！${first}和${second}都来试镜了，我来做选角导演。`,
      spot: (name, landmark) => `取景组到${name}了。先找${landmark}，咱俩就不用一路假装认路。`,
      ticket: (name, frame) => `${name}片场，${frame}这场开拍！`,
    },
    chouxiang: {
      city: (city, first, second) => `${city}频道接通。${first}、${second}发来拍摄邀请，准备接一颗！`,
      spot: (name, landmark) => `${name}坐标已点亮。寻找${landmark}，解锁这张地图。`,
      ticket: (name, frame) => `${name}已加载，${frame}模式启动！`,
    },
  };
  function shortInstruction(instruction) {
    const sentence = String(instruction || '').split(/[。！？；]/u)[0].trim();
    if (!sentence) return '';
    if (sentence.length <= 35) return sentence + '。';
    const clauses = sentence.split(/[，、]/u);
    if (clauses.length < 2 || clauses[0].length > 35) return '';
    const first = clauses[0].length < 7 && clauses[1] ? clauses.slice(0, 2).join('，') : clauses[0];
    return first.length > 35 ? '' : first + '。';
  }
  const pick = bank => bank[Math.floor(Math.random()*bank.length)];
  const clamp = (value,min,max) => Math.min(Math.max(min,max),Math.max(min,value));
  const dayKey = d => `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
  const styles = `
    :host{--ink:#243730;--accent:#d48a9b;--paper:#fffdf5;--pet:124px;display:block;font:14px/1.45 'PingFang SC','Microsoft YaHei',sans-serif;color:var(--ink);pointer-events:none;color-scheme:light}
    :host([hidden]),[hidden]{display:none!important} *{box-sizing:border-box} button{color:inherit;font:inherit;appearance:none;-webkit-appearance:none;border:0;background:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent} button:focus-visible{outline:3px solid #0a776e;outline-offset:2px} button:disabled{opacity:.6;cursor:default}
    .wrap{position:relative;width:var(--pet);display:flex;flex-direction:column;align-items:center;isolation:isolate}.actor,.trigger,.line,.panel{pointer-events:auto}.actor{position:relative;display:grid;place-items:center;width:var(--pet);height:var(--pet);padding:0;touch-action:none;user-select:none;cursor:grab}.actor:active{cursor:grabbing}.actor img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;filter:drop-shadow(0 4px 3px #20443832)}
    .trigger{min-height:36px;margin-top:-6px;position:relative;padding:0 10px;border:1px solid #749286;border-radius:30px;background:#fffdf5;box-shadow:0 2px 0 #9cafa8;font-size:12px;font-weight:700;white-space:nowrap}.trigger span{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--accent);margin-right:4px}.trigger::after{content:'▾';padding-left:4px;color:#566c63}
    .line,.panel{position:absolute;left:var(--pop-x,auto);right:var(--pop-right,0);bottom:calc(100% + 10px);width:min(219px,calc(100vw - 16px));border:1.5px solid #293d35;border-radius:14px;background:var(--paper);box-shadow:3px 4px 0 #25392e40;color:#192c24}.line{padding:9px 12px;font-size:13px;text-align:left}.line::after{content:'';position:absolute;bottom:-6px;left:var(--tail-x,80%);width:10px;height:10px;transform:rotate(45deg);border:solid #293d35;border-width:0 1.5px 1.5px 0;background:inherit}.below .line,.below .panel{bottom:auto;top:calc(100% + 8px)}.below .line::after{bottom:auto;top:-6px;transform:rotate(225deg)}
    .who{display:table;border-radius:16px;background:color-mix(in srgb,var(--accent) 27%,white);padding:1px 7px;margin-bottom:4px;color:#202c25;font-size:11px;font-weight:800}.words{overflow-wrap:anywhere}.typing::after{content:'▍';animation:blink .75s steps(1) infinite}@keyframes blink{50%{opacity:0}}
    .panel{width:min(250px,calc(100vw - 16px));padding:12px;z-index:2;max-height:min(55dvh,348px);overflow:auto;overscroll-behavior:contain}.panel h3{font-size:15px;margin:0 0 8px}.choices{display:grid;grid-template-columns:1fr 1fr;gap:5px}.choice{border:1px solid #cad6cb;border-radius:8px;display:flex;align-items:center;gap:6px;text-align:left;padding:4px 6px;min-height:36px;font-size:12px;font-weight:650}.choice .dot{display:grid;place-items:center;border-radius:50%;width:22px;height:22px;background:var(--tint)}.choice[aria-pressed=true]{color:#183e34;border-color:#507c70;background:#edf4ea}.choice[aria-pressed=true]::after{content:'✓';margin-left:auto}.controls{display:flex;align-items:center;justify-content:space-between;border-top:1px dashed #cbd6cb;margin-top:8px;padding-top:5px}.done{padding:6px 5px;min-height:36px;font-size:12px;font-weight:bold}.help{color:#5d6e63;font-size:11px;margin:5px 0 0}
    .zzz{position:absolute;top:5%;right:7%;font-weight:800;letter-spacing:.13em;animation:drift 1.6s ease-in-out infinite}.heart{position:absolute;left:var(--x);top:24%;opacity:0;pointer-events:none;animation:drift 1.1s var(--delay) ease-out forwards}@keyframes drift{0%{opacity:0;transform:translateY(5px) scale(.7)}28%{opacity:1}100%{opacity:0;transform:translateY(-32px) scale(1.2)}}
    :host([data-docked]){margin:0 0 10px}:host([data-docked]) .wrap{display:grid;grid-template-columns:44px minmax(0,1fr) auto;width:100%;min-height:45px;padding:2px 5px;border:1px solid #d9dfd1;background:#f1f4ea;border-radius:12px;align-items:center;gap:3px}:host([data-docked]) .actor{width:44px;height:44px;grid-column:1;grid-row:1;cursor:pointer;touch-action:manipulation}:host([data-docked]) .trigger{grid-column:3;grid-row:1;margin:0;padding:0 7px;box-shadow:none;min-height:34px}:host([data-docked]) .line{position:static;display:block;width:100%;grid-column:2;grid-row:1;padding:3px 2px;border:0;background:none;box-shadow:none;border-radius:4px;min-height:39px;font-size:12px;line-height:1.5}:host([data-docked]) .line::after,:host([data-docked]) .who{display:none}:host([data-docked]) .panel{position:static;grid-column:1/-1;width:100%;max-height:none;box-shadow:none;margin:2px 0 3px}:host([data-docked]) .idle-label{display:block;grid-column:2;grid-row:1;font-weight:600;font-size:12px;color:#52685b}.idle-label{display:none}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
    :host([data-home-rail]){margin:4px 16px 0}:host([data-home-rail]) .wrap{border-radius:14px;min-height:52px;padding:2px 8px;grid-template-columns:48px minmax(0,1fr) auto}:host([data-home-rail]) .actor{width:48px;height:48px;touch-action:pan-y;cursor:grab}:host([data-home-rail][data-right]) .wrap{grid-template-columns:auto minmax(0,1fr) 48px}:host([data-home-rail][data-right]) .actor{grid-column:3}:host([data-home-rail][data-right]) .trigger{grid-column:1}
    .chat-link{pointer-events:auto;text-align:left}
    :host(:not([data-docked])) .chat-link{display:block;margin:-2px 0 9px;background:#245640;color:white;border-radius:20px;padding:5px 12px;font-size:13px;font-weight:700;box-shadow:0 3px 9px #203b292b}
    :host([data-docked]) .wrap:has(.line:not([hidden])) .chat-link{visibility:hidden}
    @media(max-width:639px){:host{--pet:96px}.trigger{min-height:33px;padding:0 8px}.line{font-size:12px}}
    @media(prefers-reduced-motion:reduce){*,*::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition:none!important}}
  `;
  const active = [];
  class Pet {
    constructor(options={}) {
      this.opts=options;
      this.key=options.storageKey || 'kanshan_pet_state';
      this.timers=new Map();
      this.events=new AbortController();
      this.signal=this.events.signal;
      this.motions=matchMedia('(prefers-reduced-motion: reduce)');
      this.mobile=matchMedia('(max-width:639px)');
      this.lastContext=0;
      this.ticketTips=new WeakMap();
      let saved;
      try { saved=JSON.parse(localStorage.getItem(this.key)); } catch {}
      this.state=saved && typeof saved==='object' && !Array.isArray(saved) ? saved : {};
      this.assets = new URL(options.assetBase ? options.assetBase.replace(/\/?$/, '/') : 'assets/', _SCRIPT_BASE || document.baseURI);
      this.host=document.createElement('div');
      this.host.dataset.kanshanPet='';
      this.shadow=this.host.attachShadow({mode:'open'});
      this.shadow.innerHTML=`<style>${styles}</style><div class="wrap"><button type="button" class="actor" aria-label="和刘看山聊天，双击摸头"><img alt="" draggable="false"><span class="zzz" hidden aria-hidden="true">Z z z</span></button><span class="idle-label">刘看山陪拍中</span><button type="button" class="line" aria-label="收起对话" hidden><span class="who"></span><span class="words"></span></button><button type="button" class="trigger" aria-label="刘看山人格设置" aria-expanded="false" aria-controls="settings"><span></span><b></b></button><section class="panel" id="settings" aria-label="看山设置" hidden><h3>选个搭子陪你拍</h3><div class="choices"></div><div class="controls"><button type="button" class="done">收起</button></div><p class="help">单击聊天 · 双击摸头 · 首页长按可拖动</p></section><span class="sr" role="status" aria-live="polite"></span></div>`;
      this.$=selector=>this.shadow.querySelector(selector);
      this.line=this.$('.line');
      this.panel=this.$('.panel');
      this.actor=this.$('.actor');
      this.chat=window.createKanshanChat?.(this);
      const chatLink=document.createElement('button');
      chatLink.type='button';chatLink.className='idle-label chat-link';
      chatLink.textContent='和看山聊聊';
      chatLink.onclick=()=>this.chat?.show();
      this.$('.idle-label').replaceWith(chatLink);
      for (const key of PERSONA_ORDER) {
        const p=PERSONAS[key], chip=document.createElement('button');
        chip.type='button';chip.className='choice';chip.dataset.persona=key;
        chip.style.setProperty('--tint',p.color+'44');
        chip.innerHTML=`<span class="dot" aria-hidden="true">${p.emoji}</span>${p.name}`;
        this.$('.choices').append(chip);
      }
      this.attachTo(document.body);
      const initial=[options.persona,this.state.persona,'wenrou'].find(key=>Object.hasOwn(PERSONAS,key));
      this.setPersona(initial,false);
      this.updateStreak();
      this.animate('greet');
      this.bind();
      this.schedule();
      this.later('hello',()=>this.hello(),900);
    }
    save(){try{localStorage.setItem(this.key,JSON.stringify(this.state));}catch{}}
    later(key,fn,ms){this.cancel(key);this.timers.set(key,setTimeout(()=>{this.timers.delete(key);if(!this.signal.aborted)fn();},ms));}
    cancel(key){clearTimeout(this.timers.get(key));this.timers.delete(key);}
    attachTo(node,mode) {
      const dialog=node && (node.tagName==='DIALOG'?node:node.closest?.('dialog'));
      const parent=dialog || document.body;
      const header=dialog?.querySelector('.dialog-head') || (!dialog && document.querySelector('body > header'));
      const mobileHome=Boolean(!dialog && header && this.mobile.matches);
      if(this.host.parentElement===parent && mobileHome===this.mobileHome) return;
      this.mobileHome=mobileHome;
      this.docked=!!dialog || mobileHome;
      this.host.toggleAttribute('data-docked',this.docked);
      this.host.toggleAttribute('data-home-rail',mobileHome);
      this.host.toggleAttribute('data-right',mobileHome && this.state.mobileSide==='right');
      this.$('.help').textContent=mobileHome?'单击聊天 · 双击摸头 · 拖动看山可左右换边':this.docked?'单击聊天 · 双击摸头':'单击聊天 · 双击摸头 · 按住拖动';
      this.host.style.cssText=this.docked ? '' : `position:fixed;z-index:${Number(this.opts.zIndex)||50}`;
      if(this.persona)this.host.style.setProperty('--accent',this.persona.color);
      if(header && this.docked)header.after(this.host);else parent.append(this.host);
      this.menu(false);
      if (this.lastEvent !== 'spot' || Date.now() - this.lastContext > 150) this.clearLine();
      if(!this.docked)this.position();
    }
    position(left,bottom){
      if(this.docked)return;
      const w=this.host.offsetWidth,h=this.host.offsetHeight;
      const pos=this.state.pos || {};
      const x=Number.isFinite(left)?left:Number.isFinite(pos.x)?pos.x*(innerWidth-w):this.opts.side==='left'?12:innerWidth-w-12;
      const y=Number.isFinite(bottom)?bottom:Number.isFinite(pos.y)?pos.y*(innerHeight-h):Number(this.opts.bottom ?? 66);
      this.host.style.left=clamp(x,4,innerWidth-w-4)+'px';
      this.host.style.bottom=`max(env(safe-area-inset-bottom, 0px),${clamp(y,x+w>innerWidth-190?62:4,innerHeight-h-4)}px)`;
      this.placePopups();
    }
    placePopups(){
      if(this.docked)return;
      const rect=this.host.getBoundingClientRect();
      const popup=this.panel.hidden?this.line:this.panel;
      const width=Math.min(innerWidth-16,this.panel.hidden?219:250);
      const x=clamp(rect.right-width,8,innerWidth-width-8)-rect.left;
      this.host.style.setProperty('--pop-x',x+'px');this.host.style.setProperty('--pop-right','auto');
      this.host.style.setProperty('--tail-x',clamp(rect.width/2-x,10,width-18)+'px');
      this.$('.wrap').classList.toggle('below',rect.top < popup.offsetHeight+15 && innerHeight-rect.bottom>rect.top);
    }
    setPersona(key,announce=true){
      if(!Object.hasOwn(PERSONAS,key))return;
      this.persona=PERSONAS[key];this.state.persona=key;this.save();
      this.host.style.setProperty('--accent',this.persona.color);
      this.$('.trigger b').textContent=this.persona.name;
      this.$('.who').textContent=this.persona.emoji+' '+this.persona.name;
      this.shadow.querySelectorAll('[data-persona]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.persona===key)));
      if(announce){this.menu(false,true);this.animate('greet');this.say(switched[key]);}
      this.opts.onPersonaChange?.(key);
    }
    menu(open,restoreFocus=false){
      this.panel.hidden=!open;
      this.$('.trigger').setAttribute('aria-expanded',String(open));
      if(open){this.clearLine();this.placePopups();this.$('[aria-pressed=true][data-persona]')?.focus({preventScroll:true});}
      if(!open&&restoreFocus)this.$('.trigger').focus({preventScroll:true});
    }
    updateStreak(){
      const today=new Date(), yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);
      const prior=this.state.streak||{};
      this.state.streak={last:dayKey(today),count:prior.last===dayKey(today)?(+prior.count||1):prior.last===dayKey(yesterday)?(+prior.count||1)+1:1};
      this.save();
    }
    available(){return !document.hidden&&!this.host.hidden&&!this.signal.aborted&&!this.chat?.open&&!document.getElementById('opening')?.open;}
    animate(name,ms=duration[name]){
      this.currentAct=name;
      const src=new URL(animationFiles[name]+'.webp',this.assets).href;
      const img=this.$('img');if(img.src!==src)img.src=src;
      this.actor.dataset.act=name;this.$('.zzz').hidden=name!=='sleep';
      this.cancel('anim');if(ms)this.later('anim',()=>this.animate('idle'),ms);
    }
    hello(){
      if(!this.available()||!this.panel.hidden||this.lastContext)return;
      const p=this.persona, streak=this.state.streak.count, hour=new Date().getHours();
      const slot=hour<5||hour>=23?'late':hour<9?'morning':hour<12?'am':hour<14?'noon':hour<18?'pm':'evening';
      const prefix={morning:'早上好。',am:'上午好。',noon:'中午好。',pm:'下午好。',evening:'晚上好。'};
      this.say(streak>1?pick(p.streak).replace('{n}',streak):slot==='late'?pick(p.nights):prefix[slot]+pick(p.greet));
    }
    clearLine(){
      this.cancel('type');this.cancel('dismiss');this.line.hidden=true;this.$('.idle-label').hidden=false;
      this.$('.words').classList.remove('typing');this.$('.sr').textContent='';
    }
    say(message,ms){
      if(!message||!this.available()||!this.panel.hidden)return;
      this.clearLine();this.cancel('hello');const text=String(message),words=this.$('.words');
      this.$('.sr').textContent=this.persona.name+'刘看山说，'+text;
      this.$('.idle-label').hidden=true;this.line.hidden=false;
      const chars=Array.from(text);let i=this.motions.matches?chars.length:1;
      const type=()=>{words.textContent=chars.slice(0,i).join('');words.classList.toggle('typing',i<chars.length);if(i++<chars.length)this.later('type',type,32);};
      type();this.placePopups();this.opts.onSay?.(text,this.persona.key);
      this.later('dismiss',()=>this.clearLine(),ms || clamp(3000+chars.length*110,4100,10500));
    }
    studioMessage(context, detail) {
      if (!detail || typeof detail !== 'object') return '';
      const lines = studioLines[this.persona.key];
      const places = (window.SPOTS || []).filter(spot => spot.city === detail.city);
      if (context === 'city' && places.length >= 2) {
        return lines.city(detail.city, places[0].name, places[1].name);
      }
      const place = places.find(spot => spot.name === detail.name);
      if (!place) return '';
      if (context === 'spot') {
        const landmark = place.landmark || place.study?.anchors?.[0]?.name;
        return landmark ? lines.spot(place.name, landmark) : '';
      }
      if (context !== 'photo' || !detail.frame) return '';
      const frame = detail.frame.replaceAll(' · ', '');
      const framing = shortInstruction(detail.angle);
      const tips = [...new Set([detail.action, detail.position].map(shortInstruction).filter(x => x && x !== framing))];
      if (!tips.length) {
        if (frame === '空镜') tips.push('先用主摄拍一张全景，看看四个边角有没有多余的路牌或半截行人。');
        else if (frame === '手部特写') tips.push('先让手在画面边缘停稳，再找背景里辨得出地点的那一小块。');
        else tips.push('第一张拍完，放大检查构图，再挪半步试一次。');
      }
      if (detail.handheld && !/空镜|手部/.test(frame)) {
        tips.unshift('把握手机的那只手稍微伸远，看看屏幕里的肩线和地标有没有重叠。');
      } else if (detail.solo && !/空镜|手部/.test(frame)) {
        tips.unshift('一个人拍可以先试一次倒计时，看看自己能不能从容走到画面里。');
      }
      const ticket = document.querySelector('.photo-paper');
      if (ticket) this.ticketTips.set(ticket, {place: place.name, tips, index: 0});
      return lines.ticket(place.name, frame) + (framing || tips[0] || '');
    }
    react(context,detail,automatic=false){
      if(!this.available()||!this.panel.hidden)return;
      const now=Date.now();const stage=['turn','drop','crack'].indexOf(context);
      if(automatic && now-this.lastContext<15000)return;
      const place=typeof detail==='string'?detail:detail?.name||detail?.spot||detail?.city;
      if(context===this.lastEvent && place===this.lastPlace && now-this.lastContext<800)return;
      const msg=stage>=0?stages[this.persona.key][stage]:this.studioMessage(context, detail) || pick(this.persona.app[context] || []);
      if(!msg)return;
      this.lastContext=now;this.lastEvent=context;this.lastPlace=place;
      this.animate(stage===1?'play':context==='city'?'walk':'greet');this.say(msg.replace('{place}',typeof place==='string'&&place?place:'这一站'));
    }
    interact(twice){
      this.cancel('hello');if(!this.panel.hidden)this.menu(false);
      if(!twice && this.chat){this.chat.show();return;}
      const slept=this.currentAct==='sleep';this.animate(twice||slept?'greet':pick(['greet','play']));
      const ticketTip = this.docked && !this.mobileHome && this.ticketTips.get(document.querySelector('.photo-paper'));
      if (!twice && !slept && ticketTip) {
        const cue = ticketTip.tips[ticketTip.index++ % ticketTip.tips.length];
        this.say(`${ticketTip.place}这张，${cue}`);
      } else {
        this.say(pick(twice?this.persona.pet:slept?this.persona.wake:this.persona.click));
      }
      if(twice){this.actor.querySelectorAll('.heart').forEach(heart=>heart.remove());for(let i=0;i<5;i++){
        const heart=document.createElement('span');heart.className='heart';heart.ariaHidden='true';heart.textContent=pick(['♥','✨','💛','★']);heart.style.setProperty('--x',`${17+Math.random()*62}%`);heart.style.setProperty('--delay',i*60+'ms');this.actor.append(heart);
        this.later('heart'+i,()=>heart.remove(),1450);
      }}
    }
    bind(){
      const listen=(el,type,action,options={})=>el.addEventListener(type,action,{...options,signal:this.signal});
      listen(this.$('.trigger'),'click',()=>this.menu(this.panel.hidden));listen(this.$('.done'),'click',()=>this.menu(false,true));
      listen(this.$('.choices'),'click',e=>{const chip=e.target.closest('[data-persona]');if(chip)this.setPersona(chip.dataset.persona);});
      listen(this.line,'click',()=>this.clearLine());
      listen(this.shadow,'keydown',e=>{if(e.key==='Escape' && !this.panel.hidden){e.preventDefault();e.stopPropagation();this.menu(false,true);}});
      let drag=null, suppressClick=false,lastTap=0;
      listen(this.actor,'pointerdown',e=>{
        if(!e.isPrimary||e.button!==0)return;
        const rect=this.host.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:rect.left,bottom:innerHeight-rect.bottom,moved:false};suppressClick=false;
        if(this.mobileHome||!this.docked)this.actor.setPointerCapture?.(e.pointerId);
      });
      listen(this.actor,'pointermove',e=>{
        if(!drag||drag.id!==e.pointerId||(this.docked&&!this.mobileHome))return;
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<=6)return;
        if(this.mobileHome){
          if(!drag.moved&&Math.abs(dy)>Math.abs(dx))return;
          drag.moved=true;this.cancel('tap');lastTap=0;
          this.host.toggleAttribute('data-right',e.clientX>innerWidth/2);
          return;
        }
        drag.moved=true;this.cancel('tap');lastTap=0;this.menu(false);this.position(drag.left+dx,drag.bottom-dy);
      });
      listen(this.actor,'pointerup',e=>{
        if(!drag||drag.id!==e.pointerId)return;
        suppressClick=drag.moved;
        if(drag.moved){
          if(this.mobileHome)this.state.mobileSide=this.host.hasAttribute('data-right')?'right':'left';
          else{const r=this.host.getBoundingClientRect();this.state.pos={x:r.left/Math.max(1,innerWidth-r.width),y:(innerHeight-r.bottom)/Math.max(1,innerHeight-r.height)};}
          this.save();
        }
        drag=null;
      });
      listen(this.actor,'pointercancel',()=>{drag=null;suppressClick=true;});
      listen(this.actor,'click',e=>{
        if(suppressClick&&e.detail!==0){suppressClick=false;return;}
        if(e.detail===0){this.interact(false);return;}
        if(Date.now()-lastTap<=320){this.cancel('tap');lastTap=0;this.interact(true);}
        else{lastTap=Date.now();this.later('tap',()=>this.interact(false),320);}
      });
      listen(document,'click',e=>{
        if(e.composedPath().includes(this.host))return;
        if(!this.panel.hidden)this.menu(false);
        const el=e.target.closest?.('button,a,[role=button]');const t=el?.textContent?.trim();if(!t||t.length>30)return;
        const ctx=contextPatterns.find(([pattern])=>pattern.test(t))?.[1];
        if(ctx){const contextAtClick=this.lastContext;this.later('fallback',()=>{if(this.lastContext===contextAtClick)this.react(ctx,ctx==='city'?t:null,true);},55);}
      },{capture:true});
      listen(window,'resize',()=>this.position());
      listen(this.mobile,'change',()=>{if(!this.host.closest('dialog'))this.attachTo(document.body);});
      listen(document,'visibilitychange',()=>{
        if(document.hidden){this.clearLine();this.cancel('return');return;}
        this.later('return',()=>{if(this.panel.hidden){this.animate('greet');this.say(pick(this.persona.welcome));}},600);
      });
    }
    schedule(){
      const idle=()=>{if(this.available()&&this.panel.hidden){const r=Math.random();this.animate(r<.28?'walk':r<.48?'computer':r<.62?'play':r<.78?'sleep':'idle',r>=.62&&r<.78?9000+Math.random()*6000:undefined);}this.later('idle',idle,16000+Math.random()*20000);};
      const chat=()=>{if(this.available()&&this.currentAct!=='sleep'&&this.line.hidden&&this.panel.hidden)this.say(pick(this.persona.idle));this.later('chat',chat,55000+Math.random()*50000);};
      this.later('idle',idle,16000+Math.random()*20000);this.later('chat',chat,55000+Math.random()*50000);
    }
    hide(){this.clearLine();this.menu(false);this.host.hidden=true;}
    show(){this.host.hidden=false;this.position();}
    destroy(){this.hide();this.events.abort();for(const key of this.timers.keys())this.cancel(key);this.host.remove();const i=active.indexOf(this);if(i>=0)active.splice(i,1);}
  }
  window.KanshanPet={personas:PERSONA_ORDER.map(key=>({...PERSONAS[key]})),mount(options){const pet=new Pet(options);active.push(pet);return pet;},active(){return active.at(-1)||null;}};
  for(const name of ['say','setPersona','hide','show','destroy'])window.KanshanPet[name]=(...args)=>window.KanshanPet.active()?.[name](...args);
})();
