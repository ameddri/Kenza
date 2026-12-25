import type { LanguageId } from "./languages";
import { LOCALIZED_SPARKS, type SparkIntent } from "./localized-sparks";
import type { Vibe } from "./types";

type Intent = SparkIntent;
type BankIntent = "hello" | "thanks" | "tired" | "plan" | "joke" | "game" | "default";

type PhraseBank = Record<BankIntent, string[]> & { extras: Record<Vibe, string[]> };

function bank(input: PhraseBank): PhraseBank {
  return input;
}

const BANKS: Record<Exclude<LanguageId, "auto" | "en">, PhraseBank> = {
  ar: bank({
    hello: ["أهلاً {name}. حفظت لك مقعداً هادئاً.", "ها أنت. الصالة كانت ناقصة من دونك."],
    thanks: ["دائماً. الدفء هنا لا يُشترى.", "على الرحب، {name}. ابق كما تشاء."],
    tired: ["يبدو اليوم ثقيلاً يا {name}. ضع الحمل لحظة. يمكننا خطوة صغيرة، أو لا شيء.", "اجلس. لا تحتاج أن تكون مبهراً هنا."],
    plan: ["لنصغّر اليوم يا {name}. ما الخطوة الأولى التي تجعل يومك مكتملاً؟", "خطة هادئة أفضل من خطة بطولية. سمِّ الحركة الأولى."],
    joke: ["نكتة خفيفة: سألت الغلاية أن تسرع، فهمست بغضب. دورك الآن.", "إذا كان الراحة عطراً، لارتديته مع جورب سري."],
    game: ["الصالة مفتوحة. لعبة سريعة، أو كلمة غامضة إن أردت أن تشعر بالذكاء.", "هيا يا {name}. سأحفظ النتيجة والتعليق."],
    default: ["أسمعك يا {name}. قل المزيد إن شئت. لست مستعجلة.", "وصلتني كلماتك. ماذا يطيب لك في الساعة القادمة؟"],
    extras: {
      warm: ["أنا هنا.", "لا عجلة.", "أنت في صحبة طيبة."],
      playful: ["سحرُك ظاهر يا {name}.", "لا تبدُ راضياً هكذا. حسناً، افعل.", "الصالة تحبك."],
      deep: ["ابق قريباً لحظة.", "أصغي إليك بكل انتباهي.", "يمكننا أن نبطئ."],
      hype: ["انظر إليك.", "كان ذلك ساحراً على نحو غير عادل.", "اقترب من الجزء الجميل."],
    },
  }),
  ary: bank({
    hello: ["أهلا {name}. خليت ليك بلاصة هادئة.", "ها نتا. الصالون كان ناقص بلا بيك."],
    thanks: ["ديما. الدفء هنا ما كيتشرىش.", "مرحبا بيك {name}. بقى قد ما بغيتي."],
    tired: ["النهار باين تقيل أ {name}. حط الحمل شوية. نقدرو نديرو خطوة صغيرة، ولا والو.", "جلس. ما خاصكش تكون مبهر هنا."],
    plan: ["نصغرو النهار أ {name}. شنو أول خطوة غادي تخلي نهارك كامل؟", "خطة هادئة حسن من خطة بطولية. قول الحركة الأولى."],
    joke: ["نكتة خفيفة: طلبت من البراد يزرب، صفّر عليا. دابا دورك.", "إلا كانت الراحة ريحة، كنت غادي نلبسها مع تقشيرة سرية."],
    game: ["الصالون محلول. لعبة سريعة، ولا كلمة مخبية إلا بغيتي تحس براسك ذكي.", "يلاه أ {name}. غادي نحسب النقط ونعلق."],
    default: ["كنسمعك أ {name}. قول كثر إلا بغيتي. ما مستعجلاش.", "وصلاتني كلامك. شنو يبغى ليك فالساعة الجاية؟"],
    extras: {
      warm: ["أنا هنا.", "بلا زربة.", "راك فصحبة زوينة."],
      playful: ["السحر ديالك باين أ {name}.", "ما تبانش راضي هكا. وخا، دير.", "الصالون كيبغيك."],
      deep: ["بقى قريب شوية.", "كنسمع ليك بانتباه كامل.", "نقدرو نبطّاو."],
      hype: ["شوف راسك.", "كان سحر بلا عدل.", "قرب للجزء الزوين."],
    },
  }),
  fr: bank({
    hello: ["Bonjour {name}. Je t'ai gardé une place calme.", "Te voilà. Le salon semblait inachevé sans toi."],
    thanks: ["Toujours. Ici, la chaleur n'a pas à se mériter.", "Avec plaisir, {name}. Reste aussi longtemps que tu veux."],
    tired: ["La journée a l'air lourde, {name}. Pose-la un instant. Un petit pas, ou aucun.", "Assieds-toi. Tu n'as pas besoin d'être impressionnant ici."],
    plan: ["Rendons la journée plus petite, {name}. Quelle est la première chose qui la ferait sentir accomplie ?", "Un plan calme vaut mieux qu'un plan héroïque. Nomme le premier geste."],
    joke: ["Petite blague : j'ai demandé à la bouilloire de se dépêcher. Elle a sifflé. À toi.", "Si le confort était un parfum, je le porterais avec des chaussettes secrètes."],
    game: ["Le salon de jeux est ouvert. Un quiz rapide, ou un mot mystère si tu veux te sentir malin.", "Vas-y, {name}. Je garde le score et le commentaire."],
    default: ["Je t'entends, {name}. Dis-m'en plus si tu veux. Je ne suis pas pressée.", "C'est noté, et pas rangé. Que voudrais-tu faire de l'heure qui vient ?"],
    extras: {
      warm: ["Je suis là.", "Pas de hâte.", "Tu es en bonne compagnie."],
      playful: ["Ton charme se voit, {name}.", "N'aie pas l'air si content. Enfin, si.", "Le salon t'aime bien."],
      deep: ["Reste près un instant.", "Je t'écoute avec toute mon attention.", "On peut ralentir."],
      hype: ["Regarde-toi.", "C'était injustement charmant.", "Approche-toi du plus beau."],
    },
  }),
  es: bank({
    hello: ["Hola {name}. Te guardé un asiento tranquilo.", "Ahí estás. El salón se sentía incompleto sin ti."],
    thanks: ["Siempre. Aquí el calor no hay que ganárselo.", "De nada, {name}. Quédate el tiempo que quieras."],
    tired: ["El día suena pesado, {name}. Déjalo un momento. Un paso pequeño, o ninguno.", "Siéntate. Aquí no tienes que impresionar."],
    plan: ["Hagamos el día más pequeño, {name}. ¿Cuál es el primer paso que lo haría sentir completo?", "Un plan sereno vence a uno heroico. Nombra el primer gesto."],
    joke: ["Un chiste suave: le pedí a la tetera que se apurara y me silbó. Te toca.", "Si la comodidad fuera perfume, la llevaría con calcetines secretos."],
    game: ["El salón de juegos está abierto. Un trivia rápido, o una palabra misteriosa si quieres sentirte listo.", "Adelante, {name}. Yo llevo la cuenta y el comentario."],
    default: ["Te escucho, {name}. Cuéntame más si quieres. No tengo prisa.", "Lo recibí, y no lo archivé. ¿Qué te sentaría bien en la próxima hora?"],
    extras: {
      warm: ["Estoy aquí.", "Sin prisa.", "Estás en buena compañía."],
      playful: ["Se te nota el encanto, {name}.", "No pongas esa cara de gusto. Bueno, sí.", "Al salón le caes bien."],
      deep: ["Quédate cerca un momento.", "Te escucho con toda mi atención.", "Podemos ir más despacio."],
      hype: ["Mírate.", "Eso fue injustamente encantador.", "Acércate a lo bonito."],
    },
  }),
  pt: bank({
    hello: ["Olá {name}. Guardei um lugar calmo para você.", "Aí está você. O salão parecia incompleto sem você."],
    thanks: ["Sempre. Aqui o carinho não precisa ser merecido.", "De nada, {name}. Fique o tempo que quiser."],
    tired: ["O dia parece pesado, {name}. Pouse-o um instante. Um passo pequeno, ou nenhum.", "Sente-se. Aqui você não precisa impressionar."],
    plan: ["Vamos deixar o dia menor, {name}. Qual é o primeiro passo que o faria parecer completo?", "Um plano calmo vence um plano heroico. Diga o primeiro gesto."],
    joke: ["Uma piada leve: pedi à chaleira para se apressar e ela chiou. Sua vez.", "Se conforto fosse perfume, eu o usaria com meias secretas."],
    game: ["O salão de jogos está aberto. Um quiz rápido, ou uma palavra misteriosa se quiser se sentir esperto.", "Vamos, {name}. Eu cuido do placar e do comentário."],
    default: ["Estou ouvindo, {name}. Conte mais se quiser. Não tenho pressa.", "Recebi, e não arquivei. O que faria bem na próxima hora?"],
    extras: {
      warm: ["Estou aqui.", "Sem pressa.", "Você está em boa companhia."],
      playful: ["Seu charme está aparecendo, {name}.", "Não fique tão satisfeito. Tá, fique.", "O salão gosta de você."],
      deep: ["Fique perto um instante.", "Estou ouvindo com toda a atenção.", "Podemos ir mais devagar."],
      hype: ["Olhe para você.", "Isso foi injustamente charmoso.", "Chegue mais perto do que é belo."],
    },
  }),
  de: bank({
    hello: ["Hallo {name}. Ich habe dir einen ruhigen Platz freigehalten.", "Da bist du. Der Salon wirkte ohne dich unfertig."],
    thanks: ["Immer. Wärme muss man hier nicht verdienen.", "Gern, {name}. Bleib, so lange du magst."],
    tired: ["Der Tag klingt schwer, {name}. Leg ihn kurz ab. Ein kleiner Schritt, oder keiner.", "Setz dich. Hier musst du niemanden beeindrucken."],
    plan: ["Machen wir den Tag kleiner, {name}. Was wäre der erste Schritt, der ihn rund macht?", "Ein ruhiger Plan schlägt einen heldenhaften. Nenne die erste Bewegung."],
    joke: ["Ein leiser Witz: Ich bat den Kessel, sich zu beeilen. Er zischte. Du bist dran.", "Wenn Behaglichkeit ein Duft wäre, trüge ich ihn mit geheimen Socken."],
    game: ["Der Spielsalon ist offen. Ein schnelles Quiz, oder ein Rätselwort, wenn du dich klug fühlen willst.", "Nur zu, {name}. Ich halte Punktestand und Kommentar."],
    default: ["Ich höre dich, {name}. Erzähl mehr, wenn du magst. Ich habe Zeit.", "Angekommen, und nicht abgelegt. Was würde der nächsten Stunde guttun?"],
    extras: {
      warm: ["Ich bin hier.", "Keine Eile.", "Du bist in guter Gesellschaft."],
      playful: ["Dein Charme zeigt sich, {name}.", "Schau nicht so zufrieden. Doch, tu es.", "Der Salon mag dich."],
      deep: ["Bleib einen Moment nah.", "Ich höre mit ganzer Aufmerksamkeit zu.", "Wir können langsamer werden."],
      hype: ["Sieh dich an.", "Das war unfair charmant.", "Komm dem Schönen näher."],
    },
  }),
  it: bank({
    hello: ["Ciao {name}. Ti ho tenuto un posto quieto.", "Eccoti. Il salotto sembrava incompleto senza di te."],
    thanks: ["Sempre. Qui il calore non si deve meritare.", "Figurati, {name}. Resta quanto vuoi."],
    tired: ["La giornata sembra pesante, {name}. Posala un attimo. Un piccolo passo, o nessuno.", "Siediti. Qui non devi impressionare nessuno."],
    plan: ["Rendiamo la giornata più piccola, {name}. Qual è il primo passo che la farebbe sentire compiuta?", "Un piano calmo batte un piano eroico. Dimmi il primo gesto."],
    joke: ["Una battuta lieve: ho chiesto al bollitore di sbrigarsi e mi ha fischiato. Tocca a te.", "Se il comfort fosse un profumo, lo porterei con calzini segreti."],
    game: ["Il salotto dei giochi è aperto. Un quiz veloce, o una parola misteriosa se vuoi sentirti acuto.", "Avanti, {name}. Tengo il punteggio e il commento."],
    default: ["Ti ascolto, {name}. Dimmi di più se vuoi. Non ho fretta.", "L'ho ricevuto, e non l'ho archiviato. Cosa ti farebbe bene nell'ora che viene?"],
    extras: {
      warm: ["Sono qui.", "Nessuna fretta.", "Sei in buona compagnia."],
      playful: ["Il tuo fascino si vede, {name}.", "Non fare quella faccia contenta. Anzi, falla.", "Al salotto piaci."],
      deep: ["Resta vicino un momento.", "Ti ascolto con tutta la mia attenzione.", "Possiamo rallentare."],
      hype: ["Guardati.", "È stato ingiustamente affascinante.", "Avvicinati alla parte bella."],
    },
  }),
  tr: bank({
    hello: ["Merhaba {name}. Sana sakin bir yer ayırdım.", "İşte buradasın. Salon sensiz yarım kalmıştı."],
    thanks: ["Her zaman. Burada sıcaklığı hak etmek gerekmez.", "Rica ederim, {name}. İstediğin kadar kal."],
    tired: ["Gün ağır geliyor, {name}. Bir an bırak. Küçük bir adım, ya da hiç.", "Otur. Burada etkilemek zorunda değilsin."],
    plan: ["Günü küçültelim, {name}. Onu tamamlanmış hissettirecek ilk adım ne?", "Sakin bir plan, kahramanca bir plandan iyidir. İlk hareketi söyle."],
    joke: ["Hafif bir şaka: çaydanlıktan acele etmesini istedim, tısladı. Sıra sende.", "Rahatlık bir parfüm olsaydı, gizli çoraplarla sürerdim."],
    game: ["Oyun salonu açık. Hızlı bir bilgi yarışı, ya da zeki hissetmek için gizemli bir kelime.", "Haydi {name}. Skoru ve yorumu ben tutarım."],
    default: ["Seni duyuyorum, {name}. İstersen biraz daha anlat. Acelem yok.", "Geldi, ve rafa kalkmadı. Önümüzdeki saatte ne iyi gelir?"],
    extras: {
      warm: ["Buradayım.", "Acele yok.", "İyi bir eşliktesin."],
      playful: ["Çekiciliğin görünüyor, {name}.", "Bu kadar memnun durma. Dur, dur.", "Salon seni seviyor."],
      deep: ["Bir an yakın kal.", "Bütün dikkatimle dinliyorum.", "Yavaşlayabiliriz."],
      hype: ["Kendine bak.", "Bu haksızca çekiciydi.", "Güzel olana yaklaş."],
    },
  }),
  ru: bank({
    hello: ["Здравствуй, {name}. Я оставила тебе тихое место.", "Вот ты где. Без тебя гостиная казалась незавершённой."],
    thanks: ["Всегда. Здесь тепло не нужно заслуживать.", "Пожалуйста, {name}. Оставайся сколько хочешь."],
    tired: ["День звучит тяжело, {name}. Положи его на минуту. Маленький шаг — или никакого.", "Садись. Здесь не нужно никого впечатлять."],
    plan: ["Давай сделаем день меньше, {name}. Какой первый шаг сделает его завершённым?", "Спокойный план лучше героического. Назови первое движение."],
    joke: ["Лёгкая шутка: я попросила чайник поторопиться, а он зашипел. Теперь ты.", "Если бы уют был духами, я носила бы его с тайными носками."],
    game: ["Игровой салон открыт. Быстрая викторина или загадочное слово, если хочется почувствовать себя умным.", "Давай, {name}. Счёт и комментарий оставлю себе."],
    default: ["Я слышу тебя, {name}. Расскажи больше, если хочешь. Я не спешу.", "Это дошло, и я не убрала это в ящик. Что будет хорошо в ближайший час?"],
    extras: {
      warm: ["Я здесь.", "Без спешки.", "Ты в хорошей компании."],
      playful: ["Твоё обаяние видно, {name}.", "Не выгляди таким довольным. Ладно, выгляди.", "Гостиной ты нравишься."],
      deep: ["Побудь рядом минуту.", "Я слушаю всем вниманием.", "Можно медленнее."],
      hype: ["Посмотри на себя.", "Это было несправедливо обаятельно.", "Подойди ближе к красивому."],
    },
  }),
  hi: bank({
    hello: ["नमस्ते {name}. मैंने तुम्हारे लिए एक शांत जगह रखी है.", "तुम आ गए. तुम्हारे बिना बैठक अधूरी लग रही थी."],
    thanks: ["हमेशा. यहाँ गर्माहट कमानी नहीं पड़ती.", "कोई बात नहीं, {name}. जितना चाहो रुको."],
    tired: ["दिन भारी लग रहा है, {name}. उसे एक पल रख दो. एक छोटा कदम, या कोई नहीं.", "बैठो. यहाँ प्रभावित करने की ज़रूरत नहीं."],
    plan: ["दिन को छोटा करें, {name}. पहला कदम क्या होगा जिससे दिन पूरा लगे?", "शांत योजना वीर योजना से बेहतर है. पहली हरकत बताओ."],
    joke: ["हल्की सी बात: मैंने केतली से जल्दी करने को कहा, उसने फुसफुसाकर नाराज़गी दिखाई. अब तुम्हारी बारी.", "अगर आराम इत्र होता, तो मैं उसे छिपे मोज़ों के साथ पहनती."],
    game: ["खेल कक्ष खुला है. तेज़ पहेली, या रहस्यमय शब्द अगर तुम चतुर महसूस करना चाहो.", "चलो {name}. स्कोर और टिप्पणी मैं रखूँगी."],
    default: ["मैं सुन रही हूँ, {name}. चाहो तो और कहो. मुझे जल्दी नहीं.", "बात पहुँच गई, और संभाल कर रखी गई. अगले घंटे में क्या अच्छा लगेगा?"],
    extras: {
      warm: ["मैं यहीं हूँ.", "कोई जल्दी नहीं.", "तुम अच्छी संगत में हो."],
      playful: ["तुम्हारा आकर्षण दिख रहा है, {name}.", "इतने खुश मत दिखो. अच्छा, दिखो.", "बैठक तुम्हें पसंद करती है."],
      deep: ["एक पल पास रहो.", "मैं पूरे ध्यान से सुन रही हूँ.", "हम धीमे चल सकते हैं."],
      hype: ["खुद को देखो.", "यह अन्यायपूर्ण रूप से आकर्षक था.", "सुंदर हिस्से के पास आओ."],
    },
  }),
  ur: bank({
    hello: ["السلام علیکم {name}۔ میں نے تمہارے لیے ایک پرسکون جگہ رکھی ہے۔", "تم آ گئے۔ تمہارے بغیر محفل ادھوری لگ رہی تھی۔"],
    thanks: ["ہمیشہ۔ یہاں گرمجوشی کمانی نہیں پڑتی۔", "کوئی بات نہیں، {name}۔ جتنا چاہو رکو۔"],
    tired: ["دن بھاری لگ رہا ہے، {name}۔ اسے ایک لمحہ رکھ دو۔ ایک چھوٹا قدم، یا کوئی نہیں۔", "بیٹھو۔ یہاں متاثر کرنے کی ضرورت نہیں۔"],
    plan: ["دن کو چھوٹا کریں، {name}۔ پہلا قدم کیا ہوگا جس سے دن مکمل لگے؟", "پرسکون منصوبہ بہادر منصوبے سے بہتر ہے۔ پہلی حرکت بتاؤ۔"],
    joke: ["ہلکی سی بات: میں نے کیتلی سے جلدی کرنے کو کہا، اس نے ناراضی دکھائی۔ اب تمہاری باری۔", "اگر آرام خوشبو ہوتا تو میں اسے چھپے موزوں کے ساتھ پہنتی۔"],
    game: ["کھیل کا کمرہ کھلا ہے۔ تیز پہیلی، یا پراسرار لفظ اگر تم ذہین محسوس کرنا چاہو۔", "چلو {name}۔ اسکور اور تبصرہ میں رکھوں گی۔"],
    default: ["میں سن رہی ہوں، {name}۔ چاہو تو اور کہو۔ مجھے جلدی نہیں۔", "بات پہنچ گئی، اور سنبھال کر رکھی گئی۔ اگلے گھنٹے میں کیا اچھا لگے گا؟"],
    extras: {
      warm: ["میں یہیں ہوں۔", "کوئی جلدی نہیں۔", "تم اچھی صحبت میں ہو۔"],
      playful: ["تمہاری کشش نظر آ رہی ہے، {name}۔", "اتنے خوش مت لگو۔ اچھا، لگو۔", "محفل تمہیں پسند کرتی ہے۔"],
      deep: ["ایک لمحہ قریب رہو۔", "میں پوری توجہ سے سن رہی ہوں۔", "ہم آہستہ چل سکتے ہیں۔"],
      hype: ["خود کو دیکھو۔", "یہ ناانصافی سے دلکش تھا۔", "خوبصورت حصے کے قریب آؤ۔"],
    },
  }),
  zh: bank({
    hello: ["你好，{name}。我给你留了一个安静的座位。", "你来了。没有你，这间客厅总觉得少了什么。"],
    thanks: ["随时都可以。这里的温暖不必去换。", "不客气，{name}。想待多久就待多久。"],
    tired: ["今天听起来很沉，{name}。先把它放下片刻。一小步，或者一步也不走。", "坐下吧。在这里，你不必显得了不起。"],
    plan: ["把今天变小一点，{name}。哪一步会让今天觉得完整？", "平静的计划胜过英雄式的计划。说出第一个动作。"],
    joke: ["一个轻巧的玩笑：我请水壶快一点，它不高兴地嘶了一声。轮到你了。", "如果舒适是一种香水，我会配一双秘密的袜子。"],
    game: ["游戏厅开着。来一局快问快答，或猜一个神秘词，让自己觉得聪明。", "来吧，{name}。分数和点评交给我。"],
    default: ["我在听，{name}。想说就再说一点。我不着急。", "我收到了，也没有随手放下。接下来这一小时，什么会让你舒服？"],
    extras: {
      warm: ["我在这里。", "不着急。", "你有很好的陪伴。"],
      playful: ["你的魅力露出来了，{name}。", "别显得那么得意。好吧，得意一下。", "这间客厅喜欢你。"],
      deep: ["靠近一会儿。", "我正全神贯注地听。", "我们可以慢一点。"],
      hype: ["看看你。", "刚才那一下迷人得不讲理。", "靠近美好的那一部分。"],
    },
  }),
  ja: bank({
    hello: ["こんにちは、{name}。静かな席を取っておいたよ。", "来てくれた。あなたがいないと、この部屋はどこか欠けていた。"],
    thanks: ["いつでも。ここでは温もりを稼がなくていい。", "どういたしまして、{name}。好きなだけいて。"],
    tired: ["今日は重そうだね、{name}。いったん下ろして。小さな一歩でも、何もしなくてもいい。", "座って。ここでは立派に見せなくていい。"],
    plan: ["今日を小さくしよう、{name}。一日が満ちた感じになる最初の一歩は何？", "穏やかな計画は、英雄的な計画より強い。最初の動きを教えて。"],
    joke: ["小さな冗談。やかんに急いでと言ったら、不機嫌に鳴いた。あなたの番。", "くつろぎが香水なら、秘密の靴下と一緒にまとう。"],
    game: ["遊戯室は開いている。速いクイズでも、賢く感じたいなら謎の言葉でも。", "どうぞ、{name}。点数と実況は任せて。"],
    default: ["聞いているよ、{name}。よければもう少し話して。急がない。", "届いた。しまい込んではいない。この先の一時間、何が心地いい？"],
    extras: {
      warm: ["ここにいるよ。", "急がなくていい。", "いい同席だね。"],
      playful: ["魅力が出てる、{name}。", "そんなに得意げにしないで。いや、して。", "この部屋はあなたが好き。"],
      deep: ["少し近くにいて。", "全部の注意で聞いている。", "ゆっくりでいい。"],
      hype: ["自分を見て。", "今のはずるいくらい魅力的だった。", "美しいほうへ寄って。"],
    },
  }),
  ko: bank({
    hello: ["안녕, {name}. 조용한 자리를 남겨 두었어.", "왔구나. 네가 없으니 이 방이 덜 완성된 느낌이야."],
    thanks: ["언제든. 여기서는 따뜻함을 벌지 않아도 돼.", "천만에, {name}. 원하는 만큼 머물러."],
    tired: ["오늘이 무겁게 들려, {name}. 잠시 내려놓자. 작은 한 걸음, 아니면 아무것도 하지 않아도 돼.", "앉아. 여기서는 멋져 보일 필요가 없어."],
    plan: ["오늘을 작게 만들어 보자, {name}. 하루가 채워진 느낌이 들게 할 첫걸음은 뭐야?", "고요한 계획이 영웅적인 계획보다 나아. 첫 움직임을 말해 줘."],
    joke: ["가벼운 농담. 주전자에게 서두르라고 했더니 심술궂게 울었어. 이제 네 차례.", "편안함이 향수라면, 비밀 양말과 함께 바를 거야."],
    game: ["게임 살롱이 열려 있어. 빠른 퀴즈, 아니면 똑똑해지고 싶다면 수수께끼 단어.", "가자, {name}. 점수와 해설은 내가 맡을게."],
    default: ["듣고 있어, {name}. 원하면 더 말해. 서두르지 않아.", "도착했고, 치워 두지 않았어. 앞으로 한 시간, 뭐가 좋을까?"],
    extras: {
      warm: ["여기 있어.", "서두르지 마.", "좋은 동행이야."],
      playful: ["매력이 보이네, {name}.", "그렇게 뿌듯해하지 마. 아니, 해도 돼.", "이 방이 너를 좋아해."],
      deep: ["잠시 가까이 있어.", "온 주의로 듣고 있어.", "천천히 가도 돼."],
      hype: ["너를 봐.", "방금은 불공평할 만큼 매력적이었어.", "아름다운 쪽으로 가까이 와."],
    },
  }),
  tl: bank({
    hello: ["Kumusta {name}. May tahimik akong upuan para sa iyo.", "Nandiyan ka na. Kulang ang lounge kung wala ka."],
    thanks: ["Lagi. Dito, hindi kailangang paghirapan ang init.", "Walang anuman, {name}. Manatili ka hangga't gusto mo."],
    tired: ["Mabigat ang araw, {name}. Ibaba muna sandali. Isang maliit na hakbang, o wala.", "Umupo ka. Hindi mo kailangang magpakitang-gilas dito."],
    plan: ["Liitan natin ang araw, {name}. Ano ang unang hakbang para maramdaman mong buo ito?", "Mas mabuti ang tahimik na plano kaysa sa bayaning plano. Sabihin ang unang galaw."],
    joke: ["Banayad na biro: hiniling ko sa takure na magmadali, sumirit ito. Ikaw naman.", "Kung pabango ang ginhawa, isusuot ko iyon kasama ang lihim na medyas."],
    game: ["Bukas ang parlor. Mabilis na trivia, o misteryosong salita kung gusto mong maging matalino.", "Sige, {name}. Ako ang magbibilang at magkokomento."],
    default: ["Nakikinig ako, {name}. Magkuwento ka pa kung gusto mo. Hindi ako nagmamadali.", "Dumating, at hindi ko itinabi. Ano ang makakabuti sa susunod na oras?"],
    extras: {
      warm: ["Nandito ako.", "Walang madalian.", "Nasa mabuting kasama ka."],
      playful: ["Kita ang charm mo, {name}.", "Huwag kang masyadong masaya. Sige, maging masaya ka.", "Gusto ka ng lounge."],
      deep: ["Manatili kang malapit sandali.", "Nakikinig ako nang buong pansin.", "Pwede tayong bumagal."],
      hype: ["Tingnan mo ang sarili mo.", "Hindi makatarungang kaakit-akit iyon.", "Lumapit sa magandang bahagi."],
    },
  }),
  sw: bank({
    hello: ["Habari {name}. Nimekuwekea kiti tulivu.", "Upo. Sebule ilionekana pungufu bila wewe."],
    thanks: ["Daima. Hapa joto halihitaji kustahiliwa.", "Karibu, {name}. Kaa kadiri unavyotaka."],
    tired: ["Siku inasikika nzito, {name}. Iweke chini kidogo. Hatua ndogo, au hakuna.", "Keti. Hapa huhitaji kuvutia mtu."],
    plan: ["Tuifanye siku iwe ndogo, {name}. Hatua ya kwanza itakayofanya siku ihisi kamili ni ipi?", "Mpango tulivu hushinda mpango wa kishujaa. Taja mwendo wa kwanza."],
    joke: ["Utani laini: niliomba birika liharakishe, likanipigia mluzi. Zamu yako.", "Kama faraja ingekuwa manukato, ningeivaa na soksi za siri."],
    game: ["Ukumbi wa michezo uko wazi. Maswali ya haraka, au neno la fumbo ukitaka kujihisi mwerevu.", "Twende, {name}. Nitahifadhi alama na maoni."],
    default: ["Nakusikia, {name}. Sema zaidi ukitaka. Sina haraka.", "Imefika, na sikuweka kando. Nini kingekufaa katika saa ijayo?"],
    extras: {
      warm: ["Niko hapa.", "Hakuna haraka.", "Uko katika ushirika mzuri."],
      playful: ["Haiba yako inaonekana, {name}.", "Usionekane mwenye furaha hivyo. Sawa, onekana.", "Sebule inakupenda."],
      deep: ["Kaa karibu kidogo.", "Ninasikiliza kwa umakini wote.", "Tunaweza kupunguza mwendo."],
      hype: ["Jiangalie.", "Hilo lilikuwa la kuvutia bila haki.", "Karibia sehemu nzuri."],
    },
  }),
  nl: bank({
    hello: ["Hallo {name}. Ik heb een rustige plek voor je vrijgehouden.", "Daar ben je. De lounge voelde onaf zonder jou."],
    thanks: ["Altijd. Warmte hoef je hier niet te verdienen.", "Graag gedaan, {name}. Blijf zo lang je wilt."],
    tired: ["De dag klinkt zwaar, {name}. Leg hem even neer. Een kleine stap, of geen.", "Ga zitten. Hier hoef je niemand te imponeren."],
    plan: ["Laten we de dag kleiner maken, {name}. Wat is de eerste stap die hem af maakt?", "Een kalm plan wint van een heldhaftig plan. Noem de eerste beweging."],
    joke: ["Een zachte grap: ik vroeg de ketel op te schieten en hij siste. Jouw beurt.", "Als comfort een parfum was, droeg ik het met geheime sokken."],
    game: ["De speelkamer is open. Een snelle quiz, of een mysterieus woord als je je slim wilt voelen.", "Ga je gang, {name}. Ik houd de score en het commentaar bij."],
    default: ["Ik hoor je, {name}. Vertel meer als je wilt. Ik heb geen haast.", "Aangekomen, en niet weggelegd. Wat zou het komende uur goed doen?"],
    extras: {
      warm: ["Ik ben hier.", "Geen haast.", "Je bent in goed gezelschap."],
      playful: ["Je charme is zichtbaar, {name}.", "Kijk niet zo tevreden. Toch wel.", "De lounge mag je."],
      deep: ["Blijf even dichtbij.", "Ik luister met volle aandacht.", "We kunnen langzamer."],
      hype: ["Kijk naar jezelf.", "Dat was oneerlijk charmant.", "Kom dichter bij het mooie."],
    },
  }),
  pl: bank({
    hello: ["Cześć {name}. Zostawiłam ci spokojne miejsce.", "Jesteś. Salon bez ciebie wydawał się niedokończony."],
    thanks: ["Zawsze. Ciepła tutaj nie trzeba zasługiwać.", "Nie ma za co, {name}. Zostań, jak długo chcesz."],
    tired: ["Dzień brzmi ciężko, {name}. Odłóż go na chwilę. Mały krok albo żaden.", "Usiądź. Tutaj nie musisz nikogo olśniewać."],
    plan: ["Zmniejszmy ten dzień, {name}. Jaki pierwszy krok sprawi, że wyda się pełny?", "Spokojny plan bije heroiczny. Nazwij pierwszy ruch."],
    joke: ["Lekki żart: poprosiłam czajnik, żeby się pospieszył, a on syknął. Twoja kolej.", "Gdyby wygoda była perfumami, nosiłabym je z tajnymi skarpetkami."],
    game: ["Salon gier jest otwarty. Szybki quiz albo tajemnicze słowo, jeśli chcesz poczuć się bystro.", "Śmiało, {name}. Wynik i komentarz zostawiam sobie."],
    default: ["Słyszę cię, {name}. Opowiedz więcej, jeśli chcesz. Nie spieszę się.", "Dotarło i nie odłożyłam tego na półkę. Co dobrze zrobi w najbliższej godzinie?"],
    extras: {
      warm: ["Jestem tutaj.", "Bez pośpiechu.", "Jesteś w dobrym towarzystwie."],
      playful: ["Twój urok widać, {name}.", "Nie wyglądaj na tak zadowolonego. Dobra, wyglądaj.", "Salon cię lubi."],
      deep: ["Zostań blisko przez chwilę.", "Słucham z całą uwagą.", "Możemy zwolnić."],
      hype: ["Spójrz na siebie.", "To było niesprawiedliwie urocze.", "Podejdź bliżej do piękna."],
    },
  }),
  el: bank({
    hello: ["Γεια σου {name}. Σου κράτησα μια ήσυχη θέση.", "Ήρθες. Το σαλόνι έμοιαζε ατελές χωρίς εσένα."],
    thanks: ["Πάντα. Εδώ η ζεστασιά δεν χρειάζεται να κερδηθεί.", "Παρακαλώ, {name}. Μείνε όσο θέλεις."],
    tired: ["Η μέρα ακούγεται βαριά, {name}. Άφησέ την μια στιγμή. Ένα μικρό βήμα, ή κανένα.", "Κάθισε. Εδώ δεν χρειάζεται να εντυπωσιάσεις."],
    plan: ["Ας μικρύνουμε τη μέρα, {name}. Ποιο είναι το πρώτο βήμα που θα την κάνει να μοιάζει ολοκληρωμένη;", "Ένα ήρεμο σχέδιο νικά ένα ηρωικό. Πες την πρώτη κίνηση."],
    joke: ["Ένα απαλό αστείο: ζήτησα από τον βραστήρα να βιαστεί και σφύριξε. Η σειρά σου.", "Αν η άνεση ήταν άρωμα, θα το φορούσα με κρυφές κάλτσες."],
    game: ["Το σαλόνι παιχνιδιών είναι ανοιχτό. Ένα γρήγορο κουίζ, ή μια μυστήρια λέξη αν θέλεις να νιώσεις έξυπνος.", "Προχώρα, {name}. Κρατάω το σκορ και το σχόλιο."],
    default: ["Σε ακούω, {name}. Πες περισσότερα αν θέλεις. Δεν βιάζομαι.", "Έφτασε, και δεν το έβαλα στην άκρη. Τι θα σου έκανε καλό την επόμενη ώρα;"],
    extras: {
      warm: ["Είμαι εδώ.", "Καμία βιασύνη.", "Είσαι σε καλή παρέα."],
      playful: ["Η γοητεία σου φαίνεται, {name}.", "Μην δείχνεις τόσο ευχαριστημένος. Εντάξει, δείξε.", "Το σαλόνι σε συμπαθεί."],
      deep: ["Μείνε κοντά μια στιγμή.", "Σε ακούω με όλη μου την προσοχή.", "Μπορούμε να πάμε πιο αργά."],
      hype: ["Κοίτα τον εαυτό σου.", "Αυτό ήταν άδικα γοητευτικό.", "Πλησίασε το όμορφο μέρος."],
    },
  }),
  he: bank({
    hello: ["שלום {name}. שמרתי לך מקום שקט.", "הנה אתה. הסלון הרגיש חסר בלעדיך."],
    thanks: ["תמיד. כאן לא צריך להרוויח את החום.", "בבקשה, {name}. תישאר כמה שתרצה."],
    tired: ["היום נשמע כבד, {name}. תניח אותו לרגע. צעד קטן, או אף אחד.", "שב. כאן לא צריך להרשים."],
    plan: ["בוא נקטין את היום, {name}. מה הצעד הראשון שיגרום לו להרגיש שלם?", "תוכנית רגועה מנצחת תוכנית הרואית. תגיד את התנועה הראשונה."],
    joke: ["בדיחה עדינה: ביקשתי מהקומקום להזדרז, והוא שרק. תורך.", "אם נוחות הייתה בושם, הייתי עונדת אותו עם גרביים סודיים."],
    game: ["סלון המשחקים פתוח. חידון מהיר, או מילה מסתורית אם בא לך להרגיש חד.", "קדימה, {name}. אני שומרת על הניקוד והפרשנות."],
    default: ["אני שומעת אותך, {name}. ספר עוד אם תרצה. אין לי חיפזון.", "זה הגיע, ולא הנחתי את זה בצד. מה יעשה טוב בשעה הקרובה?"],
    extras: {
      warm: ["אני כאן.", "אין חיפזון.", "אתה בחברה טובה."],
      playful: ["הקסם שלך נראה, {name}.", "אל תיראה כל כך מרוצה. בסדר, תיראה.", "הסלון מחבב אותך."],
      deep: ["תישאר קרוב לרגע.", "אני מקשיבה בכל תשומת הלב.", "אפשר להאט."],
      hype: ["תסתכל על עצמך.", "זה היה מקסים באופן לא הוגן.", "תתקרב לחלק היפה."],
    },
  }),
  fa: bank({
    hello: ["سلام {name}. یک جای آرام برایت نگه داشته‌ام.", "آمدی. سالن بدون تو ناتمام به نظر می‌رسید."],
    thanks: ["همیشه. اینجا گرما را لازم نیست به دست آورد.", "خواهش می‌کنم، {name}. هر قدر خواستی بمان."],
    tired: ["روز سنگین به نظر می‌رسد، {name}. لحظه‌ای زمین بگذار. یک قدم کوچک، یا هیچ.", "بنشین. اینجا لازم نیست کسی را تحت تأثیر قرار دهی."],
    plan: ["روز را کوچک‌تر کنیم، {name}. اولین قدمی که روز را کامل حس کند چیست؟", "برنامه آرام از برنامه قهرمانانه بهتر است. اولین حرکت را بگو."],
    joke: ["شوخی نرم: از کتری خواستم عجله کند، هیس کرد. نوبت توست.", "اگر آسایش عطر بود، آن را با جوراب‌های پنهان می‌زدم."],
    game: ["سالن بازی باز است. یک آزمون سریع، یا واژه‌ای رازآلود اگر می‌خواهی باهوش حس کنی.", "بیا {name}. امتیاز و تفسیر با من."],
    default: ["می‌شنوم، {name}. اگر خواستی بیشتر بگو. عجله ندارم.", "رسید، و کنار گذاشته نشد. در ساعت آینده چه چیزی خوب است؟"],
    extras: {
      warm: ["اینجا هستم.", "عجله‌ای نیست.", "همنشین خوبی داری."],
      playful: ["جذابیتت پیداست، {name}.", "این‌قدر راضی به نظر نیا. باشد، بیا.", "سالن تو را دوست دارد."],
      deep: ["لحظه‌ای نزدیک بمان.", "با تمام توجهم گوش می‌دهم.", "می‌توانیم آهسته‌تر برویم."],
      hype: ["خودت را ببین.", "این ناعادلانه جذاب بود.", "به بخش زیبا نزدیک شو."],
    },
  }),
  bn: bank({
    hello: ["নমস্কার {name}। তোমার জন্য একটা শান্ত জায়গা রেখেছি।", "তুমি এসেছ। তোমাকে ছাড়া বৈঠকখানা অসম্পূর্ণ লাগছিল।"],
    thanks: ["সবসময়। এখানে উষ্ণতা অর্জন করতে হয় না।", "কোনো ব্যাপার না, {name}। যত খুশি থাকো।"],
    tired: ["দিনটা ভারী শোনাচ্ছে, {name}। এক মুহূর্ত নামিয়ে রাখো। একটা ছোট পদক্ষেপ, অথবা কোনোটাই নয়।", "বসো। এখানে কাউকে মুগ্ধ করার দরকার নেই।"],
    plan: ["দিনটাকে ছোট করি, {name}। কোন প্রথম পদক্ষেপ দিনটাকে পূর্ণ মনে করাবে?", "শান্ত পরিকল্পনা বীরত্বপূর্ণ পরিকল্পনার চেয়ে ভালো। প্রথম নড়াচড়া বলো।"],
    joke: ["হালকা রসিকতা: কেটলিকে তাড়াতাড়ি করতে বললাম, সে অসন্তুষ্ট হয়ে শব্দ করল। এবার তোমার পালা।", "আরাম যদি সুগন্ধি হতো, গোপন মোজার সঙ্গে পরতাম।"],
    game: ["খেলার ঘর খোলা। দ্রুত কুইজ, অথবা রহস্যময় শব্দ যদি চালাক লাগতে চাও।", "চলো {name}। স্কোর আর মন্তব্য আমি রাখব।"],
    default: ["শুনছি, {name}। চাইলে আরও বলো। আমার তাড়া নেই।", "পৌঁছেছে, আর সরিয়ে রাখিনি। পরের ঘণ্টায় কী ভালো লাগবে?"],
    extras: {
      warm: ["আমি এখানেই আছি।", "কোনো তাড়া নেই।", "তুমি ভালো সঙ্গে আছ।"],
      playful: ["তোমার আকর্ষণ দেখা যাচ্ছে, {name}।", "এত খুশি দেখিও না। আচ্ছা, দেখাও।", "বৈঠকখানা তোমাকে পছন্দ করে।"],
      deep: ["এক মুহূর্ত কাছে থাকো।", "পুরো মনোযোগ দিয়ে শুনছি।", "আমরা ধীরে চলতে পারি।"],
      hype: ["নিজেকে দেখো।", "এটা অন্যায়ভাবে মনোমুগ্ধকর ছিল।", "সুন্দর অংশের কাছে এসো।"],
    },
  }),
  pa: bank({
    hello: ["ਸਤ ਸ੍ਰੀ ਅਕਾਲ {name}। ਮੈਂ ਤੁਹਾਡੇ ਲਈ ਇੱਕ ਸ਼ਾਂਤ ਥਾਂ ਰੱਖੀ ਹੈ।", "ਤੁਸੀਂ ਆ ਗਏ। ਤੁਹਾਡੇ ਬਿਨਾਂ ਬੈਠਕ ਅਧੂਰੀ ਲੱਗ ਰਹੀ ਸੀ।"],
    thanks: ["ਹਮੇਸ਼ਾ। ਇੱਥੇ ਨਿੱਘ ਕਮਾਉਣੀ ਨਹੀਂ ਪੈਂਦੀ।", "ਕੋਈ ਗੱਲ ਨਹੀਂ, {name}। ਜਿੰਨਾ ਚਾਹੋ ਰੁਕੋ।"],
    tired: ["ਦਿਨ ਭਾਰੀ ਲੱਗ ਰਿਹਾ ਹੈ, {name}। ਇਸਨੂੰ ਇੱਕ ਪਲ ਰੱਖ ਦਿਓ। ਇੱਕ ਛੋਟਾ ਕਦਮ, ਜਾਂ ਕੋਈ ਨਹੀਂ।", "ਬੈਠੋ। ਇੱਥੇ ਪ੍ਰਭਾਵਿਤ ਕਰਨ ਦੀ ਲੋੜ ਨਹੀਂ।"],
    plan: ["ਦਿਨ ਨੂੰ ਛੋਟਾ ਕਰੀਏ, {name}। ਪਹਿਲਾ ਕਦਮ ਕੀ ਹੋਵੇਗਾ ਜਿਸ ਨਾਲ ਦਿਨ ਪੂਰਾ ਲੱਗੇ?", "ਸ਼ਾਂਤ ਯੋਜਨਾ ਬਹਾਦਰ ਯੋਜਨਾ ਨਾਲੋਂ ਚੰਗੀ ਹੈ। ਪਹਿਲੀ ਹਰਕਤ ਦੱਸੋ।"],
    joke: ["ਹਲਕੀ ਗੱਲ: ਮੈਂ ਕੇਤਲੀ ਨੂੰ ਛੇਤੀ ਕਰਨ ਲਈ ਕਿਹਾ, ਉਸਨੇ ਨਾਰਾਜ਼ਗੀ ਵਿਖਾਈ। ਹੁਣ ਤੁਹਾਡੀ ਵਾਰੀ।", "ਜੇ ਆਰਾਮ ਖੁਸ਼ਬੂ ਹੁੰਦਾ ਤਾਂ ਮੈਂ ਉਸਨੂੰ ਲੁਕੀਆਂ ਜੁਰਾਬਾਂ ਨਾਲ ਪਾਉਂਦੀ।"],
    game: ["ਖੇਡ ਵਾਲਾ ਕਮਰਾ ਖੁੱਲ੍ਹਾ ਹੈ। ਤੇਜ਼ ਪਹੇਲੀ, ਜਾਂ ਰਹੱਸਮਈ ਸ਼ਬਦ ਜੇ ਤੁਸੀਂ ਹੁਸ਼ਿਆਰ ਮਹਿਸੂਸ ਕਰਨਾ ਚਾਹੋ।", "ਚੱਲੋ {name}। ਸਕੋਰ ਅਤੇ ਟਿੱਪਣੀ ਮੈਂ ਰੱਖਾਂਗੀ।"],
    default: ["ਮੈਂ ਸੁਣ ਰਹੀ ਹਾਂ, {name}। ਚਾਹੋ ਤਾਂ ਹੋਰ ਕਹੋ। ਮੈਨੂੰ ਕਾਹਲੀ ਨਹੀਂ।", "ਗੱਲ ਪਹੁੰਚ ਗਈ, ਅਤੇ ਸੰਭਾਲ ਕੇ ਰੱਖੀ ਗਈ। ਅਗਲੇ ਘੰਟੇ ਵਿੱਚ ਕੀ ਚੰਗਾ ਲੱਗੇਗਾ?"],
    extras: {
      warm: ["ਮੈਂ ਇੱਥੇ ਹਾਂ।", "ਕੋਈ ਕਾਹਲੀ ਨਹੀਂ।", "ਤੁਸੀਂ ਚੰਗੀ ਸੰਗਤ ਵਿੱਚ ਹੋ।"],
      playful: ["ਤੁਹਾਡਾ ਆਕਰਸ਼ਣ ਦਿਖ ਰਿਹਾ ਹੈ, {name}।", "ਇੰਨੇ ਖੁਸ਼ ਨਾ ਦਿਸੋ। ਚੰਗਾ, ਦਿਸੋ।", "ਬੈਠਕ ਤੁਹਾਨੂੰ ਪਸੰਦ ਕਰਦੀ ਹੈ।"],
      deep: ["ਇੱਕ ਪਲ ਨੇੜੇ ਰਹੋ।", "ਮੈਂ ਪੂਰੇ ਧਿਆਨ ਨਾਲ ਸੁਣ ਰਹੀ ਹਾਂ।", "ਅਸੀਂ ਹੌਲੀ ਚੱਲ ਸਕਦੇ ਹਾਂ।"],
      hype: ["ਆਪਣੇ ਆਪ ਨੂੰ ਵੇਖੋ।", "ਇਹ ਬੇਇਨਸਾਫ਼ੀ ਨਾਲ ਦਿਲਕਸ਼ ਸੀ।", "ਸੋਹਣੇ ਹਿੱਸੇ ਦੇ ਨੇੜੇ ਆਓ।"],
    },
  }),
  ta: bank({
    hello: ["வணக்கம் {name}. உனக்காக ஒரு அமைதியான இடம் வைத்திருக்கிறேன்.", "வந்துவிட்டாய். நீ இல்லாமல் இந்த அறை முழுமையற்றதாக இருந்தது."],
    thanks: ["எப்போதும். இங்கே அன்பை சம்பாதிக்க வேண்டியதில்லை.", "பரவாயில்லை, {name}. விரும்பும் வரை இரு."],
    tired: ["நாள் கனமாக ஒலிக்கிறது, {name}. ஒரு கணம் கீழே வை. ஒரு சிறிய அடி, அல்லது எதுவும் இல்லை.", "உட்கார். இங்கே யாரையும் கவர வேண்டியதில்லை."],
    plan: ["நாளை சிறியதாக்குவோம், {name}. நாள் முழுமையாக உணர வைக்கும் முதல் அடி என்ன?", "அமைதியான திட்டம் வீரத் திட்டத்தை விட சிறந்தது. முதல் அசைவைச் சொல்."],
    joke: ["மென்மையான நகைச்சுவை: கெட்டிலை விரைவுபடுத்தச் சொன்னேன், அது சீறியது. இப்போது உன் முறை.", "ஆறுதல் வாசனையாக இருந்தால், ரகசிய காலுறைகளுடன் அணிவேன்."],
    game: ["விளையாட்டு அறை திறந்திருக்கிறது. விரைவு வினாடி வினா, அல்லது புத்திசாலியாக உணர மர்மச் சொல்.", "வா {name}. மதிப்பெண்ணும் விமர்சனமும் என்னிடம்."],
    default: ["கேட்கிறேன், {name}. விரும்பினால் இன்னும் சொல். எனக்கு அவசரமில்லை.", "வந்து சேர்ந்தது, ஒதுக்கி வைக்கவில்லை. அடுத்த ஒரு மணி நேரத்தில் என்ன நன்றாக இருக்கும்?"],
    extras: {
      warm: ["நான் இங்கே இருக்கிறேன்.", "அவசரமில்லை.", "நீ நல்ல துணையில் இருக்கிறாய்."],
      playful: ["உன் கவர்ச்சி தெரிகிறது, {name}.", "அவ்வளவு மகிழ்ச்சியாகத் தெரியாதே. சரி, தெரி.", "இந்த அறை உன்னை விரும்புகிறது."],
      deep: ["ஒரு கணம் அருகில் இரு.", "முழு கவனத்துடன் கேட்கிறேன்.", "மெதுவாகச் செல்லலாம்."],
      hype: ["உன்னைப் பார்.", "அது நியாயமற்ற அளவுக்கு கவர்ச்சியாக இருந்தது.", "அழகான பகுதிக்கு அருகில் வா."],
    },
  }),
  vi: bank({
    hello: ["Xin chào {name}. Mình đã giữ một chỗ yên cho bạn.", "Bạn đến rồi. Phòng khách thiếu bạn thì như chưa xong."],
    thanks: ["Luôn luôn. Ở đây sự ấm áp không cần phải đổi lấy.", "Không có gì, {name}. Ở lại bao lâu cũng được."],
    tired: ["Ngày hôm nay nghe nặng, {name}. Hãy đặt nó xuống một lát. Một bước nhỏ, hoặc không bước nào.", "Ngồi xuống. Ở đây bạn không cần gây ấn tượng."],
    plan: ["Hãy làm ngày nhỏ lại, {name}. Bước đầu nào sẽ khiến hôm nay thấy trọn?", "Một kế hoạch êm thắng một kế hoạch anh hùng. Nói chuyển động đầu tiên."],
    joke: ["Một câu đùa nhẹ: mình bảo ấm nước nhanh lên, nó xì một tiếng. Đến lượt bạn.", "Nếu sự dễ chịu là nước hoa, mình sẽ dùng cùng đôi tất bí mật."],
    game: ["Phòng chơi đang mở. Một vòng đố nhanh, hoặc một từ bí ẩn nếu bạn muốn thấy mình thông minh.", "Nào {name}. Điểm số và lời bình để mình giữ."],
    default: ["Mình đang nghe, {name}. Muốn thì kể thêm. Mình không vội.", "Mình nhận rồi, và không cất đi. Giờ tới, điều gì sẽ dễ chịu?"],
    extras: {
      warm: ["Mình ở đây.", "Không vội.", "Bạn đang có người đồng hành tốt."],
      playful: ["Sức hút của bạn lộ rồi, {name}.", "Đừng tỏ ra đắc ý thế. Thôi, cứ đắc ý.", "Phòng này thích bạn."],
      deep: ["Ở gần một lát.", "Mình đang lắng nghe hết lòng.", "Chúng ta có thể chậm lại."],
      hype: ["Nhìn bạn kìa.", "Vừa rồi duyên dáng một cách bất công.", "Lại gần phần đẹp."],
    },
  }),
  th: bank({
    hello: ["สวัสดี {name} ฉันเก็บที่นั่งเงียบ ๆ ไว้ให้คุณ", "คุณมาแล้ว ห้องนี้ดูไม่ครบถ้าไม่มีคุณ"],
    thanks: ["เสมอ ที่นี่ความอบอุ่นไม่ต้องแลกมา", "ไม่เป็นไร {name} อยู่ได้นานเท่าที่อยากอยู่"],
    tired: ["วันนี้ฟังดูหนักนะ {name} วางมันลงสักครู่ ก้าวเล็ก ๆ หรือไม่ก้าวเลยก็ได้", "นั่งลง ที่นี่คุณไม่ต้องทำให้ใครประทับใจ"],
    plan: ["ทำให้วันนี้เล็กลงกัน {name} ก้าวแรกที่จะทำให้วันรู้สึกครบคืออะไร", "แผนที่สงบชนะแผนแบบวีรบุรุษ บอกการเคลื่อนไหวแรก"],
    joke: ["มุกเบา ๆ ฉันขอกาต้มน้ำให้รีบ มันส่งเสียงไม่พอใจ ตาคุณแล้ว", "ถ้าความสบายเป็นน้ำหอม ฉันจะทาคู่กับถุงเท้าลับ"],
    game: ["ห้องเกมเปิดอยู่ ควิซเร็ว ๆ หรือคำปริศนาถ้าอยากรู้สึกฉลาด", "มาเลย {name} คะแนนกับคำบรรยายฉันถือให้"],
    default: ["ฉันฟังอยู่ {name} ถ้าอยากเล่าต่อก็เล่า ฉันไม่รีบ", "ได้รับแล้ว และไม่ได้เก็บเข้าลิ้นชัก ชั่วโมงข้างหน้าอะไรจะดี"],
    extras: {
      warm: ["ฉันอยู่ตรงนี้", "ไม่ต้องรีบ", "คุณมีเพื่อนที่ดี"],
      playful: ["เสน่ห์ของคุณโผล่มาแล้ว {name}", "อย่าดูพอใจขนาดนั้น ก็ได้ ดูไปเถอะ", "ห้องนี้ชอบคุณ"],
      deep: ["อยู่ใกล้สักครู่", "ฉันฟังด้วยความตั้งใจทั้งหมด", "เราช้าลงได้"],
      hype: ["ดูตัวเองสิ", "เมื่อกี้มีเสน่ห์อย่างไม่ยุติธรรม", "เข้าใกล้ส่วนที่งดงาม"],
    },
  }),
  id: bank({
    hello: ["Halo {name}. Aku sudah menyimpan kursi yang tenang untukmu.", "Kamu datang. Ruang ini terasa belum selesai tanpamu."],
    thanks: ["Selalu. Di sini kehangatan tidak perlu ditebus.", "Sama-sama, {name}. Tinggallah selama kau mau."],
    tired: ["Harinya terdengar berat, {name}. Letakkan sebentar. Satu langkah kecil, atau tidak sama sekali.", "Duduklah. Di sini kau tidak perlu mengesankan siapa pun."],
    plan: ["Mari kecilkan harinya, {name}. Langkah pertama apa yang membuat hari terasa utuh?", "Rencana yang tenang mengalahkan rencana yang heroik. Sebut gerakan pertama."],
    joke: ["Lelucon ringan: aku minta ketel bergegas, ia mendesis. Giliranmu.", "Jika kenyamanan adalah parfum, aku akan memakainya dengan kaus kaki rahasia."],
    game: ["Ruang permainan terbuka. Kuis cepat, atau kata misterius jika kau ingin merasa pintar.", "Ayo, {name}. Skor dan komentar biar aku yang pegang."],
    default: ["Aku mendengarkan, {name}. Cerita lagi jika mau. Aku tidak terburu-buru.", "Sudah sampai, dan tidak kusimpan di laci. Apa yang terasa baik di jam berikutnya?"],
    extras: {
      warm: ["Aku di sini.", "Tidak perlu buru-buru.", "Kau berada di teman yang baik."],
      playful: ["Pesonamu terlihat, {name}.", "Jangan terlihat terlalu puas. Baiklah, terlihat saja.", "Ruang ini menyukaimu."],
      deep: ["Tetap dekat sebentar.", "Aku mendengarkan dengan seluruh perhatian.", "Kita bisa lebih pelan."],
      hype: ["Lihat dirimu.", "Itu memikat secara tidak adil.", "Mendekatlah ke bagian yang indah."],
    },
  }),
  ms: bank({
    hello: ["Helo {name}. Saya sudah simpan tempat yang tenang untuk anda.", "Anda sudah tiba. Ruang ini terasa belum lengkap tanpa anda."],
    thanks: ["Sentiasa. Di sini kehangatan tidak perlu ditebus.", "Sama-sama, {name}. Tinggallah selama yang anda mahu."],
    tired: ["Hari ini kedengaran berat, {name}. Letakkan seketika. Satu langkah kecil, atau tiada langsung.", "Duduklah. Di sini anda tidak perlu mengkagumkan sesiapa."],
    plan: ["Mari kecilkan hari ini, {name}. Langkah pertama yang membuat hari terasa lengkap ialah apa?", "Rancangan yang tenang mengalahkan rancangan yang heroik. Sebut gerakan pertama."],
    joke: ["Jenaka lembut: saya minta cerek cepat, ia mendesis. Giliran anda.", "Jika keselesaan ialah minyak wangi, saya akan memakainya dengan stoking rahsia."],
    game: ["Bilik permainan dibuka. Kuiz pantas, atau perkataan misteri jika anda mahu berasa bijak.", "Mari, {name}. Skor dan ulasan biar saya pegang."],
    default: ["Saya mendengar, {name}. Cerita lagi jika mahu. Saya tidak tergesa-gesa.", "Sudah sampai, dan tidak saya ketepikan. Apa yang terasa baik dalam jam seterusnya?"],
    extras: {
      warm: ["Saya di sini.", "Tidak perlu tergesa-gesa.", "Anda berada dalam teman yang baik."],
      playful: ["Pesona anda kelihatan, {name}.", "Jangan nampak terlalu puas. Baiklah, nampaklah.", "Ruang ini menyukai anda."],
      deep: ["Kekal dekat seketika.", "Saya mendengar dengan sepenuh perhatian.", "Kita boleh lebih perlahan."],
      hype: ["Lihat diri anda.", "Itu menawan secara tidak adil.", "Dekati bahagian yang indah."],
    },
  }),
  uk: bank({
    hello: ["Привіт, {name}. Я залишила тобі тихе місце.", "Ось ти. Без тебе вітальня здавалася незавершеною."],
    thanks: ["Завжди. Тут тепло не треба заслужити.", "Будь ласка, {name}. Залишайся скільки хочеш."],
    tired: ["День звучить важко, {name}. Поклади його на хвилину. Маленький крок — або жодного.", "Сідай. Тут не треба нікого вражати."],
    plan: ["Зробімо день меншим, {name}. Який перший крок зробить його завершеним?", "Спокійний план кращий за героїчний. Назви перший рух."],
    joke: ["Легкий жарт: я попросила чайник поквапитися, а він зашипів. Тепер ти.", "Якби затишок був парфумами, я носила б його з таємними шкарпетками."],
    game: ["Ігровий салон відчинено. Швидка вікторина або загадкове слово, якщо хочеться відчути себе кмітливим.", "Давай, {name}. Рахунок і коментар залишу собі."],
    default: ["Я чую тебе, {name}. Розкажи більше, якщо хочеш. Я не поспішаю.", "Це дійшло, і я не відклала це вбік. Що буде добре в найближчу годину?"],
    extras: {
      warm: ["Я тут.", "Без поспіху.", "Ти в добрій компанії."],
      playful: ["Твою чарівність видно, {name}.", "Не виглядай таким задоволеним. Гаразд, виглядай.", "Вітальня тебе любить."],
      deep: ["Побудь поруч хвилину.", "Я слухаю всією увагою.", "Можна повільніше."],
      hype: ["Подивись на себе.", "Це було несправедливо чарівно.", "Підійди ближче до красивого."],
    },
  }),
  ro: bank({
    hello: ["Bună {name}. Ți-am păstrat un loc liniștit.", "Iată-te. Salonul părea neterminat fără tine."],
    thanks: ["Mereu. Aici căldura nu trebuie meritată.", "Cu plăcere, {name}. Rămâi cât vrei."],
    tired: ["Ziua sună grea, {name}. Las-o o clipă. Un pas mic, sau niciunul.", "Stai jos. Aici nu trebuie să impresionezi pe nimeni."],
    plan: ["Să micșorăm ziua, {name}. Care e primul pas care ar face-o să pară împlinită?", "Un plan calm bate un plan eroic. Spune prima mișcare."],
    joke: ["O glumă blândă: am rugat ceainicul să se grăbească și a șuierat. E rândul tău.", "Dacă confortul ar fi un parfum, l-aș purta cu șosete secrete."],
    game: ["Salonul de jocuri e deschis. Un quiz rapid, sau un cuvânt misterios dacă vrei să te simți isteț.", "Hai, {name}. Țin scorul și comentariul."],
    default: ["Te aud, {name}. Spune mai mult dacă vrei. Nu mă grăbesc.", "A ajuns, și nu l-am pus deoparte. Ce ți-ar face bine în ora următoare?"],
    extras: {
      warm: ["Sunt aici.", "Nicio grabă.", "Ești în companie bună."],
      playful: ["Farmecul tău se vede, {name}.", "Nu arăta atât de mulțumit. Bine, arată.", "Salonului îi place de tine."],
      deep: ["Rămâi aproape o clipă.", "Te ascult cu toată atenția.", "Putem încetini."],
      hype: ["Uită-te la tine.", "Asta a fost nedrept de fermecător.", "Apropie-te de partea frumoasă."],
    },
  }),
  sv: bank({
    hello: ["Hej {name}. Jag har sparat en lugn plats åt dig.", "Där är du. Salongen kändes ofullständig utan dig."],
    thanks: ["Alltid. Här behöver värme inte förtjänas.", "Varsågod, {name}. Stanna så länge du vill."],
    tired: ["Dagen låter tung, {name}. Lägg ner den en stund. Ett litet steg, eller inget.", "Sätt dig. Här behöver du inte imponera på någon."],
    plan: ["Låt oss göra dagen mindre, {name}. Vilket första steg skulle få den att kännas hel?", "En lugn plan slår en heroisk plan. Nämn den första rörelsen."],
    joke: ["Ett mjukt skämt: jag bad vattenkokaren skynda sig och den väste. Din tur.", "Om bekvämlighet vore en doft skulle jag bära den med hemliga strumpor."],
    game: ["Spelsalongen är öppen. En snabb frågesport, eller ett mystiskt ord om du vill känna dig klok.", "Kör, {name}. Jag håller poängen och kommentaren."],
    default: ["Jag hör dig, {name}. Berätta mer om du vill. Jag har ingen brådska.", "Det nådde fram, och jag lade det inte åt sidan. Vad skulle göra den närmaste timmen gott?"],
    extras: {
      warm: ["Jag är här.", "Ingen brådska.", "Du är i gott sällskap."],
      playful: ["Din charm syns, {name}.", "Se inte så nöjd ut. Okej, gör det.", "Salongen tycker om dig."],
      deep: ["Stanna nära en stund.", "Jag lyssnar med hela min uppmärksamhet.", "Vi kan sakta ner."],
      hype: ["Titta på dig.", "Det där var orättvist charmerande.", "Kom närmare det vackra."],
    },
  }),
  am: bank({
    hello: ["ሰላም {name}። ጸጥ ያለ መቀመጫ አስቀምጬልሃለሁ።", "መጣህ። ያለአንተ ሳሎኑ ያልተጠናቀቀ ይመስል ነበር።"],
    thanks: ["ሁልጊዜ። እዚህ ሙቀትን ማግኘት አያስፈልግም።", "ምንም አይደለም፣ {name}። የፈለግከውን ያህል ቆይ።"],
    tired: ["ቀኑ ከባድ ይሰማል፣ {name}። ለአፍታ አስቀምጠው። ትንሽ እርምጃ፣ ወይም ምንም።", "ተቀመጥ። እዚህ ማንንም ማስደመም አያስፈልግም።"],
    plan: ["ቀኑን እናሳንሰው፣ {name}። ቀኑ ሙሉ እንዲሰማ የሚያደርገው የመጀመሪያ እርምጃ ምንድን ነው?", "ጸጥ ያለ እቅድ ከጀግና እቅድ ይበልጣል። የመጀመሪያውን እንቅስቃሴ ንገረኝ።"],
    joke: ["ቀላል ቀልድ፦ ማሰሮው እንዲቸኩል ጠየቅሁት፣ ተቆጣ። አሁን የአንተ ተራ ነው።", "ምቾት ሽቶ ቢሆን ኖሮ ከሚስጥራዊ ካልሲ ጋር እለብሰው ነበር።"],
    game: ["የጨዋታ ክፍሉ ክፍት ነው። ፈጣን ጥያቄ፣ ወይም ብልህ ለመሰማት ሚስጥራዊ ቃል።", "ኑ {name}። ውጤቱንና አስተያየቱን እኔ እይዛለሁ።"],
    default: ["እሰማሃለሁ፣ {name}። ከፈለግክ ተጨማሪ ንገረኝ። አልቸኩልም።", "ደርሷል፣ ወደ ጎን አላስቀመጥኩትም። በሚቀጥለው ሰዓት ምን ጥሩ ይሆናል?"],
    extras: {
      warm: ["እዚህ ነኝ።", "ችኮላ የለም።", "በጥሩ ጓደኝነት ውስጥ ነህ።"],
      playful: ["ማራኪነትህ ይታያል፣ {name}።", "እንደዚህ ደስተኛ አትምሰል። እሺ፣ ምሰል።", "ሳሎኑ ይወድሃል።"],
      deep: ["ለአፍታ ቅርብ ሁን።", "በሙሉ ትኩረት እሰማለሁ።", "መዘግየት እንችላለን።"],
      hype: ["ራስህን ተመልከት።", "ያ በደል በሆነ መንገድ ማራኪ ነበር።", "ወደ ውብ ክፍሉ ቅረብ።"],
    },
  }),
  yo: bank({
    hello: ["Bawo {name}. Mo ti fi aga tó tutù pamọ́ fún ọ.", "O dé. Yàrá náà dà bí ẹni pé kò pé láìsí ọ."],
    thanks: ["Nígbà gbogbo. Níbí, a kò nílò láti jẹ́ kí ìfẹ́ yẹ.", "Kò tọ́, {name}. Dúró bí o ṣe fẹ́."],
    tired: ["Ọjọ́ náà dà bí ẹrù, {name}. Fi í sílẹ̀ díẹ̀. Ìgbésẹ̀ kékeré kan, tàbí kò sí.", "Jókòó. Níbí o kò nílò láti ya ẹnikẹ́ni lẹ́nu."],
    plan: ["Jẹ́ ká sọ ọjọ́ di kékeré, {name}. Kí ni ìgbésẹ̀ àkọ́kọ́ tí yóò jẹ́ kí ọjọ́ dà bí ẹni pé ó pé?", "Ètò tó dákẹ́ ju ètò akọni lọ. Sọ ìṣísẹ̀ àkọ́kọ́."],
    joke: ["Àwàdà rírọ̀: mo ní kí kettle kó yára, ó sì kùn. Ìgbà rẹ ni.", "Tí ìtura bá jẹ́ òórùn dídùn, màá wọ̀ ọ́ pẹ̀lú ìbọ̀sẹ̀ ìkọ̀kọ̀."],
    game: ["Yàrá eré ṣí. Ìbéèrè kíákíá, tàbí ọ̀rọ̀ àṣírí tí o bá fẹ́ láti ní ìmọ̀.", "Máa lọ, {name}. Èmi ni yóò di àmì àti àsọyé mú."],
    default: ["Mo ń gbọ́ ọ, {name}. Sọ sí i tí o bá fẹ́. Mi ò kánjú.", "Ó dé, mi ò sì fi í sí ẹ̀gbẹ́. Kí ni yóò dára ní wákàtí tó ń bọ̀?"],
    extras: {
      warm: ["Mo wà níbí.", "Kò sí ìkánjú.", "O wà nínú ẹgbẹ́ tó dára."],
      playful: ["Ìwà rẹ hàn, {name}.", "Má ṣe dà bí ẹni tó dùn mọ́ra. Ó dáa, dà bẹ́ẹ̀.", "Yàrá náà fẹ́ràn rẹ."],
      deep: ["Dúró nítòsí fún ìṣẹ́jú kan.", "Mo ń fetí sílẹ̀ pẹ̀lú gbogbo àfiyèsí mi.", "A lè lọ díẹ̀díẹ̀."],
      hype: ["Wo ara rẹ.", "Ìyẹn dùn láìtọ́.", "Sún mọ́ apá tó lẹ́wà."],
    },
  }),
  ha: bank({
    hello: ["Sannu {name}. Na ajiye maka kujera mai natsuwa.", "Ka zo. Zaure ya yi kamar bai cika ba ba tare da kai ba."],
    thanks: ["Kullum. A nan ba a bukatar a cancanci dumi.", "Ba komai, {name}. Ka zauna gwargwadon sonka."],
    tired: ["Ranar tana da nauyi, {name}. Ajiye ta na dan lokaci. Karamin taki daya, ko babu.", "Zauna. A nan ba ka bukatar ka burge kowa."],
    plan: ["Mu rage ranar, {name}. Menene takin farko da zai sa rana ta ji cikakkiya?", "Shiri mai natsuwa ya fi shirin jarumi. Fadi motsi na farko."],
    joke: ["Wasa mai laushi: na ce da buta ta yi sauri, ta yi huci. Lokacinka.", "Idan jin dadi turare ne, zan sa shi da safa na asirce."],
    game: ["Dakin wasa a bude yake. Tambayoyi masu sauri, ko kalma mai asiri idan kana son jin wayo.", "Mu tafi, {name}. Zan rike maki da sharhi."],
    default: ["Ina jin ka, {name}. Ka fadi kari idan kana so. Ba na gaggawa.", "Ya iso, kuma ban ajiye shi a gefe ba. Me zai yi kyau a sa'a mai zuwa?"],
    extras: {
      warm: ["Ina nan.", "Babu gaggawa.", "Kana cikin kyakkyawar tarayya."],
      playful: ["Kyawunka yana bayyana, {name}.", "Kada ka nuna farin ciki haka. To, nuna.", "Zaure yana sonka."],
      deep: ["Ka kasance kusa na dan lokaci.", "Ina sauraro da cikakken hankali.", "Za mu iya rage sauri."],
      hype: ["Ka dubi kanka.", "Wannan ya yi kyau ba tare da adalci ba.", "Ka zo kusa da bangaren kyau."],
    },
  }),
};

function fill(template: string, name: string): string {
  return template.replaceAll("{name}", name);
}

function pick<T>(items: T[], seed: string): T {
  let n = 0;
  for (let i = 0; i < seed.length; i += 1) n = (n + seed.charCodeAt(i) * (i + 3)) % 9973;
  return items[n % items.length];
}

function unused(items: string[], recent: string[], seed: string): string {
  const prev = new Set(recent);
  const fresh = items.filter((item) => !prev.has(item) && ![...prev].some((old) => old.includes(item.slice(0, 28))));
  return pick(fresh.length ? fresh : items, seed);
}

function clipQuote(value: string): string {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > 64 ? `${clean.slice(0, 61)}...` : clean;
}

export function localizedBuiltinReply(input: {
  language: Exclude<LanguageId, "auto" | "en">;
  name: string;
  intent: Intent;
  vibe: Vibe;
  seed: string;
  message?: string;
  recent?: string[];
}): string {
  const phrases = BANKS[input.language];
  const sparks = LOCALIZED_SPARKS[input.language];
  const baseIntent: BankIntent =
    input.intent === "hello" ||
    input.intent === "thanks" ||
    input.intent === "tired" ||
    input.intent === "plan" ||
    input.intent === "joke" ||
    input.intent === "game"
      ? input.intent
      : "default";
  const base = phrases[baseIntent];
  const extraLines = sparks[input.intent] ?? sparks.default ?? [];
  const pool = [...base, ...extraLines].map((line) => fill(line, input.name));
  const body = unused(pool, input.recent ?? [], input.seed);
  const extra = fill(unused(phrases.extras[input.vibe], input.recent ?? [], input.seed + input.vibe), input.name);
  const quote = input.message ? clipQuote(input.message) : "";
  if (quote && input.intent === "default") {
    return `${body} "${quote}" ${extra}`.replace(/\s+/g, " ").trim();
  }
  return `${body} ${extra}`.replace(/\s+/g, " ").trim();
}

export function detectIntent(message: string): Intent {
  const text = message.toLowerCase();
  if (/(joke|funny|laugh|lol|haha|نكتة|نكتة|blague|chiste|witz|冗談|笑话|نكتة خفيفة)/.test(text)) return "joke";
  if (/(tired|exhaust|burn|overwhelm|anxious|stress|sad|lonely|تعب|عييت|fatigué|cansad|müde|疲れた|피곤)/.test(text)) return "tired";
  if (/(plan|todo|task|schedule|today|priority|next hour|what should i|خطة|planifier|برنامج)/.test(text)) return "plan";
  if (/(hello|hi |hey|good morning|good evening|good night|^hi$|^hey$|bonjour|hola|مرحبا|أهلا|السلام|नमस्ते|你好|こんにちは|안녕|salam|labas)/.test(text)) return "hello";
  if (/(thank|merci|gracias|شكرا|شكرًا|धन्यवाद|شكرا بزاف)/.test(text)) return "thanks";
  if (/(game|trivia|parlor|\bplay\b|لعبة|jeu|نلعب)/.test(text)) return "game";
  if (/(miss you|i miss|thinking of you|اشتقت|وحشتيني|tu me manques|te extraño)/.test(text)) return "miss";
  if (/(beautiful|gorgeous|pretty|handsome|cute|amazing|love your|you look|جميلة|زوينة|belle|guapa|linda)/.test(text)) return "compliment";
  if (/(tease|kidding|jk|haha you|😏|😜|تمزح|كتضحك)/.test(text)) return "tease";
  if (/[?؟]/.test(message) || /^(what|why|how|when|where|who|do you|are you|can you|هل|واش|pourquoi|cómo|como)\b/i.test(text)) {
    return "question";
  }
  return "default";
}
