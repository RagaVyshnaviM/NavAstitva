from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import (
    Assessment, AssessmentQuestion, AssessmentAnswer, WorkerProfile, Skill
)
from backend.app.schemas.schemas import (
    AssessmentQuestionResponse, AssessmentResultResponse
)
from backend.app.auth.dependencies import get_current_worker
from backend.app.ai.assessment_engine import calculate_assessment_result

router = APIRouter(prefix="/assessments", tags=["Assessments"])

@router.get("/list")
def list_available_assessments(db: Session = Depends(get_db)):
    assessments = db.query(Assessment).all()
    results = []
    for a in assessments:
        results.append({
            "id": a.id,
            "skill_name": a.skill.name if a.skill else "General Trade",
            "title": a.title,
            "description": a.description,
            "total_questions": a.total_questions,
            "passing_score": a.passing_score,
            "time_limit_minutes": a.time_limit_minutes,
            "category": a.skill.category if a.skill else "Vocational"
        })
    return results

QUESTION_TRANSLATIONS: Dict[str, Dict[str, str]] = {
    # Carpenter Question
    "Which joint provides the highest tensile strength when joining two perpendicular wooden members?": {
        "hi": "दो लकड़ियों को 90 डिग्री के कोण पर सबसे मजबूत तरीके से जोड़ने के लिए कौन सा जोड़ (Joint) सबसे अच्छा है?",
        "te": "రెండు చెక్క ముక్కలను 90 డిగ్రీల కోణంలో దృఢంగా కలపడానికి అత్యుత్తమ జాయింట్ ఏది?",
        "ta": "இரண்டு மரத்துண்டுகளை 90 டிகிரி கோணத்தில் இணைக்க மிகவும் வலுவான ஜாயிண்ட் எது?",
        "mr": "दोन लाकडे ९० अंशाच्या कोनात सर्वात मजबूत पद्धतीने जोडण्यासाठी कोणता सांधा (Joint) सर्वोत्तम आहे?",
        "bn": "দুটি কাঠকে ৯০ ডিগ্রি কোণে সবচেয়ে শক্তভাবে যুক্ত করার জন্য কোন জয়েন্টটি সেরা?",
        "kn": "ಎರಡು ಮರದ ತುಂಡುಗಳನ್ನು 90 ಡಿಗ್ರಿ ಕೋನದಲ್ಲಿ ಗಟ್ಟಿಯಾಗಿ ಜೋಡಿಸಲು ಅತ್ಯುತ್ತಮ ಜಾಯಿಂಟ್ ಯಾವುದು?",
        "gu": "બે લાકડાને 90 ડિગ્રીના ખૂણે સૌથી મજબૂત રીતે જોડવા માટે કયો જોઈન્ટ શ્રેષ્ઠ છે?",
        "or": "ଦୁଇଟି କାଠକୁ ୯୦ ଡିଗ୍ରୀ କୋଣରେ ସବୁଠାରୁ ମଜବୁତ ଭାବରେ ଯୋଡିବା ପାଇଁ କେଉଁ ଜଏଣ୍ଟ ଶ୍ରେଷ୍ଠ?",
        "pa": "ਦੋ ਲੱਕੜਾਂ ਨੂੰ 90 ਡਿਗਰੀ ਦੇ ਕੋਣ 'ਤੇ ਸਭ ਤੋਂ ਮਜ਼ਬੂਤ ਤਰੀਕੇ ਨਾਲ ਜੋੜਨ ਲਈ ਕਿਹੜਾ ਜੋੜ ਸਭ ਤੋਂ ਵਧੀਆ ਹੈ?",
        "ml": "രണ്ട് മരക്കഷണങ്ങൾ 90 ഡിഗ്രി കോണിൽ ഏറ്റവും ശക്തമായി ബന്ധിപ്പിക്കാൻ ഏത് ജോയിന്റാണ് മികച്ചത്?",
        "as": "দুখন কাঠ ৯০ ডিগ্ৰী কোণত আটাইতকৈ শক্তিশালীভাৱে যোগ কৰিবলৈ কোনটো জইণ্ট শ্ৰেষ্ঠ?"
    },
    "Simple Butt Joint": {
        "hi": "साधारण बट जोड़ (Butt Joint)",
        "te": "సాధారణ బట్ జాయింట్",
        "ta": "சாதாரண பட் ஜாயிண்ட்",
        "mr": "साधा बट सांधा",
        "bn": "সাধারণ বাট জয়েন্ট",
        "kn": "ಸಾಧಾರಣ ಬಟ್ ಜಾಯಿಂಟ್",
        "gu": "સામાન્ય બટ જોઈન્ટ",
        "or": "ସାଧାରଣ ବଟ ଜଏଣ୍ଟ",
        "pa": "ਸਧਾਰਨ ਬਟ ਜੋੜ",
        "ml": "സാധാരണ ബട്ട് ജോയിന്റ്",
        "as": "সাধাৰণ বাট জইণ্ট"
    },
    "Mortise and Tenon Joint": {
        "hi": "मोर्टिस और टेनन जोड़ (Mortise & Tenon)",
        "te": "మోర్టైస్ మరియు టెనాన్ జాయింట్ (Mortise & Tenon)",
        "ta": "மார்டிஸ் மற்றும் டெனான் ஜாயிண்ட்",
        "mr": "मॉर्टिस आणि टेनॉन सांधा",
        "bn": "মর্টিস এবং টেনন জয়েন্ট",
        "kn": "ಮಾರ್ಟೈಸ್ ಮತ್ತು ಟೆನಾನ್ ಜಾಯಿಂಟ್",
        "gu": "મોર્ટિસ અને ટેનન જોઈન્ટ",
        "or": "ମୋର୍ଟାଇସ ଏବଂ ଟେନନ ଜଏଣ୍ଟ",
        "pa": "ਮੋਰਟਿਸ ਅਤੇ ਟੇਨਨ ਜੋੜ",
        "ml": "മോർട്ടിസ് ആൻഡ് ടെനൺ ജോയിന്റ്",
        "as": "মৰ্টিচ আৰু টেনন জইণ্ট"
    },
    "Lap Joint with glue only": {
        "hi": "केवल गोंद के साथ लैप जोड़",
        "te": "కేవలం గ్లూ పూయడం",
        "ta": "பசை மட்டுமே கொண்ட லேப் ஜாயிண்ட்",
        "mr": "फक्त डिंकासह लॅप सांधा",
        "bn": "শুধু আঠা দিয়ে ল্যাপ জয়েন্ট",
        "kn": "ಕೇವಲ ಗ್ಲೂ ನೊಂದಿಗೆ ಲ್ಯಾಪ್ ಜಾಯಿಂಟ್",
        "gu": "માત્ર ગુંદર સાથે લેપ જોઈન્ટ",
        "or": "କେବଳ ଗ୍ଲୁ ସହିତ ଲ୍ୟାପ ଜଏଣ୍ଟ",
        "pa": "ਸਿਰਫ਼ ਗੂੰਦ ਨਾਲ ਲੈਪ ਜੋੜ",
        "ml": "അശ്രദ്ധമായ ഗ്ലൂ ജോയിന്റ്",
        "as": "কেৱল আঠাৰে লেপ জইণ্ট"
    },
    "Edge Miter without spline": {
        "hi": "बिना स्प्लाइन के एज माइटर",
        "te": "మేకు మాత్రమే కొట్టడం",
        "ta": "ஸ்ப்லைன் இல்லாத எட்ஜ் மைட்டர்",
        "mr": "स्प्लाइनशिवाय एज मायटर",
        "bn": "স্প্লাইন ছাড়া এজ মাইটার",
        "kn": "ಎಡ್ಜ್ ಮೈಟರ್",
        "gu": "એજ માઈટર",
        "or": "ଏଜ ମାଇଟର",
        "pa": "ਐਜ ਮਾਈਟਰ",
        "ml": "എഡ്ജ് മൈറ്റർ",
        "as": "এডজ মাইটাৰ"
    },

    # Plumber Question
    "Why is a P-trap installed beneath sinks and sanitary fixtures?": {
        "hi": "सिंक और वॉशबेसिन के नीचे P-ट्रैप (P-Trap) क्यों लगाया जाता है?",
        "te": "సింక్ మరియు వాష్ బేసిన్ కింద P-ట్రాప్ (P-Trap) ఎందుకు ఏర్పాటు చేస్తారు?",
        "ta": "சிங்க் மற்றும் கழிப்பறை சாதனங்களின் கீழ் P-ட்ராப் ஏன் பொருத்தப்படுகிறது?",
        "mr": "सिंक आणि वॉशबेसिनच्या खाली P-ट्रॅप का बसवला जातो?",
        "bn": "সিঙ্ক এবং ওয়াশবেসিনের নিচে P-ট্র্যাপ কেন লাগানো হয়?",
        "kn": "ಸಿಂಕ್ ಮತ್ತು ವಾಶ್ ಬೇಸಿನ್ ಅಡಿಯಲ್ಲಿ P-ಟ್ರಾಪ್ ಏಕೆ ಅಳವಡಿಸಲಾಗುತ್ತದೆ?",
        "gu": "સિંક અને વૉશબેસિન નીચે P-ટ્રેપ કેમ લગાવવામાં આવે છે?",
        "or": "ସିଙ୍କ ଏବଂ ୱାଶବେସିନ ତଳେ P-ଟ୍ରାପ କାହିଁକି ଲଗାଯାଏ?",
        "pa": "ਸਿੰਕ ਅਤੇ ਵਾਸ਼ਬੇਸਿਨ ਦੇ ਹੇਠਾਂ P-ਟ੍ਰੈਪ ਕਿਉਂ ਲਗਾਇਆ ਜਾਂਦਾ ਹੈ?",
        "ml": "സിങ്കിനും വാഷ് ബേസിനും താഴെ P-ട്രാപ്പ് എന്തിനാണ് ഘടിപ്പിക്കുന്നത്?",
        "as": "চিঙ্ক আৰু ৱাশ্ববেচিনৰ তলত P-ট্ৰেপ কিয় লগোৱা হয়?"
    },
    "To increase water pressure inside pipes": {
        "hi": "पाइप के अंदर पानी का दबाव बढ़ाने के लिए",
        "te": "పైపులలో నీటి ఒత్తిడిని పెంచడానికి",
        "ta": "குழாய்களில் நீர் அழுத்தத்தை அதிகரிக்க",
        "mr": "पाण्याचा दाब वाढवण्यासाठी",
        "bn": "পানির চাপ বাড়াতে",
        "kn": "ನೀರಿನ ಒತ್ತಡ ಹೆಚ್ಚಿಸಲು",
        "gu": "પાણીનું દબાણ વધારવા",
        "or": "ଜଳ ଚାପ ବୃଦ୍ଧି ପାଇଁ",
        "pa": "ਪਾਣੀ ਦਾ ਦਬਾਅ ਵਧਾਉਣ ਲਈ",
        "ml": "വാട്ടർ പ്രഷർ കൂട്ടാൻ",
        "as": "পানীৰ চাপ বঢ়াবলৈ"
    },
    "To maintain a water seal preventing sewer gases from entering living spaces": {
        "hi": "पानी की सील बनाकर गटर/सीवर की बदबू और जहरीली गैसों को घर में आने से रोकने के लिए",
        "te": "నీటి సీల్ ద్వారా డ్రైనేజీ దుర్వాసన మరియు రసాయన వాయువులు ఇంట్లోకి రాకుండా నిరోధించడానికి",
        "ta": "சாக்கடை வாயுக்கள் வீட்டிற்குள் நுழைவததைத் தடுக்கும் நீர் முத்திரையைப் பராமரிக்க",
        "mr": "पाण्याचा सील बनवून गटाराची दुर्गंधी घरात येण्यापासून रोखण्यासाठी",
        "bn": "ড্রেনের দুর্গন্ধ ও ক্ষতিকর গ্যাস ঘরে প্রবেশে বাধা দিতে ওয়াটার সিল তৈরি রাখা",
        "kn": "ಚರಂಡಿ ದುರ್ವಾಸನೆ ಮತ್ತು ಅನಿಲಗಳು ಮನೆಗೆ ಬರದಂತೆ ತಡೆಯಲು",
        "gu": "ગટરની દુર્ગંધ અને ઝેરી ગેસ ઘરમાં આવતા રોકવા માટે",
        "or": "ଡ୍ରେନେଜ ଦୁର୍ଗନ୍ଧ ଘରକୁ ନଆସିବା ପାଇଁ ୱାଟର ସିଲ ରଖିବା",
        "pa": "ਸੀਵਰ ਦੀ ਬਦਬੂ ਘਰ ਵਿੱਚ ਆਉਣ ਤੋਂ ਰੋਕਣ ਲਈ",
        "ml": "ദുർഗന്ധവും വാതകങ്ങളും വീട്ടിലേക്ക് കടക്കാതിരിക്കാൻ വാട്ടർ സീൽ നിലനിർത്താൻ",
        "as": "পানীৰ চিল ৰାখি ড্ৰেইনৰ দুৰ্গন্ধ ঘৰত নোসোমাবলৈ"
    },
    "To cool down the hot water line": {
        "hi": "गर्म पानी को ठंडा करने के लिए",
        "te": "వేడి నీటిని చల్లబరచడానికి",
        "ta": "சூடான நீரை ತண்மையாக்க",
        "mr": "गरम पाणी थंड करण्यासाठी",
        "bn": "গরম পানি ঠান্ডা করার জন্য",
        "kn": "ಬಿಸಿ ನೀರನ್ನು ತಣ್ಣಗಾಗಿಸಲು",
        "gu": "ગરમ પાણી ઠંડુ કરવા",
        "or": "ଗରମ ପାଣି ଥଣ୍ଡା କରିବାକୁ",
        "pa": "ਗਰਮ ਪਾਣੀ ਠੰਡਾ ਕਰਨ ਲਈ",
        "ml": "ചൂടുവെള്ളം തണുപ്പിക്കാൻ",
        "as": "গৰম পানী ঠাণ্ডા কৰিবলৈ"
    },
    "To speed up drainage exit velocity": {
        "hi": "पानी के निकलने की गति बढ़ाने के लिए",
        "te": "నీటి బయటకు వెళ్ళే వేగాన్ని పెంచడానికి",
        "ta": "நீர் வெளியேறும் வேகத்தை அதிகரிக்க",
        "mr": "पाण्याचा निचरा जलद करण्यासाठी",
        "bn": "পানি নিষ্কাশন দ্রুত করতে",
        "kn": "ನೀರು ಬೇಗ ಹರಿದುಹೋಗಲು",
        "gu": "પાણી ઝડપથી નિકાલ કરવા",
        "or": "ଜଳ ନିଷ୍କାସନ ବେଗ ବୃଦ୍ଧି ପାଇଁ",
        "pa": "ਪਾਣੀ ਦੀ ਨਿਕਾਸੀ ਤੇਜ਼ ਕਰਨ ਲਈ",
        "ml": "ഓവുചാൽ വേഗത കൂട്ടാൻ",
        "as": "পানী ওলাই ଯୋৱা বেগ বঢ়াবলৈ"
    },

    # Electrician Question
    "When installing a 16A MCB in a residential distribution board, what wire gauge (sq mm) copper conductor is required?": {
        "hi": "घर के मुख्य बोर्ड में 16 एंपियर MCB लगाते समय न्यूनतम कितने sq mm कॉपर वायर (तांबे के तार) का उपयोग करना चाहिए?",
        "te": "ఇంటి డిస్ట్రిబ్యూషన్ బోర్డులో 16A MCB ఏర్పాటు చేయడానికి ఏ సైజు కాపర్ వైర్ (sq mm) వాడాలి?",
        "ta": "வீட்டு விநியோக பலகையில் 16A MCB பொருத்தும்போது எவ்வளவு sq mm செப்பு கம்பி தேவை?",
        "mr": "घरातील मुख्य बोर्डात १६A MCB बसवताना किती sq mm तांब्याची वायर वापरणे आवश्यक आहे?",
        "bn": "বাড়ির ডিস্ট্রিবিউশন বোর্ডে ১৬A MCB লাগানোর সময় কত sq mm তামার তার প্রয়োজন?",
        "kn": "ಮನೆಯ ಡಿಸ್ಟ್ರಿಬ್ಯೂಷನ್ ಬೋರ್ಡ್‌ನಲ್ಲಿ 16A MCB ಅಳವಡಿಸುವಾಗ ಎಷ್ಟು sq mm ತಾಮ್ರದ ವೈರ್ လိုအပ်?",
        "gu": "ઘરના મેઈન બોર્ડમાં 16A MCB લગાવતી વખતે કેટલા sq mm કોપર વાયરની જરૂર પડે છે?",
        "or": "ଘରର ମୁଖ୍ୟ ବୋର୍ଡରେ ୧୬A MCB ଲଗାଇବା ସମୟରେ କେତେ sq mm ତମ୍ବା ତାର ଦରକାର?",
        "pa": "ਘਰ ਦੇ ਮੁੱਖ ਬੋਰਡ ਵਿੱਚ 16A MCB ਲਗਾਉਂਦੇ ਸਮੇਂ ਕਿੰਨੇ sq mm ਤਾਂਬੇ ਦੀ ਤਾਰ ਚਾਹੀਦੀ ਹੈ?",
        "ml": "വീട്ടിലെ ഡിസ്ട്രിബ്യൂഷൻ ബോർഡിൽ 16A MCB ഘടിപ്പിക്കുമ്പോൾ എത്ര sq mm കോപ്പർ വയർ വേണം?",
        "as": "ঘৰৰ মেইন ব’ৰ্ডত ১৬A MCB লগাওঁতে কিমান sq mm তামৰ তাঁৰৰ প্ৰয়োজন?"
    },
    "What is the primary function of an earth wire in domestic electrical installations?": {
        "hi": "घरेलू बिजली वायरिंग में अर्थिंग (Earth Wire) का मुख्य उद्देश्य क्या है?",
        "te": "ఇళ్లలో ఎలక్ట్రికల్ వైరింగ్‌లో ఎర్తింగ్ (Earth Wire) యొక్క ముఖ్య ఉద్దేశ్యం ఏమిటి?"
    },
    "To increase the voltage supply to appliances": {
        "hi": "उपकरणों को अधिक वोल्टेज देना",
        "te": "వోల్టేజ్‌ని పెంచడం కోసం"
    },
    "To provide a low-resistance path to direct leakage current safely into the ground": {
        "hi": "लीकेज करंट को सुरक्षित रूप से जमीन में प्रवाहित कर झटके से बचाना",
        "te": "లీకేజ్ కరెంట్‌ను సురక్షితంగా భూమిలోకి పంపి షాక్ నుండి కాపాడటానికి"
    },
    "To reduce electrical energy consumption": {
        "hi": "बिजली बिल कम करना",
        "te": "కరెంట్ బిల్లు తగ్గించడం కోసం"
    },
    "To replace the neutral return path permanently": {
        "hi": "न्यूट्रल तार को हमेशा के लिए बदलना",
        "te": "న్యూట్రల్ వైర్‌ను తొలగించడానికి"
    },
    "Which instrument is used to measure insulation resistance in high-voltage lines?": {
        "hi": "हाई-वोल्टेज लाइनों में इंसुलेशन रेजिस्टेंस मापने के लिए किस उपकरण का उपयोग किया जाता है?",
        "te": "హై-వోల్టేజ్ లైన్లలో ఇన్సులేషన్ రెసిస్టెన్స్‌ను కొలవడానికి ఏ పరికరాన్ని ఉపయోగిస్తారు?"
    },
    "Megger / Insulation Tester": {
        "hi": "मेगर / इंसुलेशन टेस्टर",
        "te": "మేగర్ / ఇన్సులేషన్ టెస్టర్ (Megger)"
    },
    "Thermometer": {
        "hi": "थर्मामीटर",
        "te": "థర్మామీటర్"
    },
    "Hydrometer": {
        "hi": "हाइड्रोमीटर",
        "te": "హైడ్రోమీటర్"
    },
    "Barometer": {
        "hi": "बैरोमीटर",
        "te": "బారోమీటర్"
    }
}


@router.get("/{assessment_id}/questions", response_model=List[AssessmentQuestionResponse])
def get_assessment_questions(
    assessment_id: str,
    language: str = "en",
    db: Session = Depends(get_db)
):
    # Try fetching questions for specific language first
    questions = db.query(AssessmentQuestion).filter(
        AssessmentQuestion.assessment_id == assessment_id,
        AssessmentQuestion.language == language
    ).all()

    if not questions:
        questions = db.query(AssessmentQuestion).filter(
            AssessmentQuestion.assessment_id == assessment_id
        ).all()

    if not questions:
        raise HTTPException(status_code=404, detail="No questions found for this assessment")

    # If language requested is not English, dynamically translate question and options
    if language and language != "en":
        for q in questions:
            q_trans = QUESTION_TRANSLATIONS.get(q.question_text, {})
            if language in q_trans:
                q.question_text = q_trans[language]

            opt_a = QUESTION_TRANSLATIONS.get(q.option_a, {})
            if language in opt_a:
                q.option_a = opt_a[language]

            opt_b = QUESTION_TRANSLATIONS.get(q.option_b, {})
            if language in opt_b:
                q.option_b = opt_b[language]

            opt_c = QUESTION_TRANSLATIONS.get(q.option_c, {})
            if language in opt_c:
                q.option_c = opt_c[language]

            opt_d = QUESTION_TRANSLATIONS.get(q.option_d, {})
            if language in opt_d:
                q.option_d = opt_d[language]

    return questions

@router.post("/{assessment_id}/submit", response_model=AssessmentResultResponse)
def submit_assessment(
    assessment_id: str,
    payload: Dict[str, Any], # e.g. {"submissions": [{"question_id": "...", "answer_text_or_option": "B"}], "language": "en"}
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    submissions = payload.get("submissions", [])
    language = payload.get("language", "en")

    if not submissions:
        raise HTTPException(status_code=400, detail="Submission must contain answers")

    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")

    answer_record = calculate_assessment_result(
        db=db,
        worker_id=worker.id,
        assessment_id=assessment_id,
        submissions=submissions,
        language=language
    )

    badge = "GOLD_ASSESSMENT" if answer_record.score >= 80 else ("SILVER_ASSESSMENT" if answer_record.score >= 60 else None)

    return AssessmentResultResponse(
        assessment_id=assessment_id,
        skill=assessment.skill.name if assessment.skill else "Trade Craft",
        score=answer_record.score,
        passed=answer_record.passed,
        total_questions=len(submissions),
        correct_count=answer_record.answers_json.get("correct_count", 0),
        feedback=answer_record.feedback_notes or "AI-assisted assessment completed.",
        badge_awarded=badge,
        answers_detail=answer_record.answers_json.get("submissions", [])
    )

@router.get("/my-history")
def get_assessment_history(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    answers = db.query(AssessmentAnswer).filter(
        AssessmentAnswer.worker_id == worker.id
    ).order_by(AssessmentAnswer.created_at.desc()).all()

    return [
        {
            "id": a.id,
            "assessment_id": a.assessment_id,
            "skill_name": a.assessment.skill.name if a.assessment and a.assessment.skill else "Trade",
            "score": a.score,
            "passed": a.passed,
            "completed_at": a.completed_at,
            "feedback": a.feedback_notes
        }
        for a in answers
    ]
