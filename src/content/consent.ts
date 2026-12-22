/**
 * Consent notice shown above the enquiry form's tick box (DPDP Act 2023, sections 5–6; DPDP Rules 2025, rule 3).
 * It must stand on its own: what is collected, why, how to withdraw, how to use your rights and how to complain.
 *
 * Bump CONSENT_VERSION whenever any wording below changes. The version and language are stored with every
 * enquiry as proof of what the person agreed to; git history keeps the old wording.
 */
export const CONSENT_VERSION = "2026-12-22";

export type NoticeLang = "en" | "hi" | "mr";
export const NOTICE_LANGS: { code: NoticeLang; label: string }[] = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "mr", label: "मराठी" },
];

type Notice = {
  title: string; collect: string; why: string; rights: string; withdraw: string; complain: string; full: string;
  agree: string; error: string; otherLangs: string;
};

export const consentNotice: Record<NoticeLang, Notice> = {
  en: {
    title: "How we use your details",
    collect: "What we collect: your name, company, email, mobile number, your requirement and message, and any file you attach.",
    why: "Why: only to reply to this enquiry and prepare a quotation.",
    rights: "You can withdraw consent, or ask to see, correct or delete your data, at any time:",
    withdraw: "privacy request form",
    complain: "If you are not satisfied with our answer, you can also complain to the Data Protection Board of India from 13 May 2027.",
    full: "Full privacy notice",
    agree: "I am 18 or older and I agree that ADD MET Surface Technology may use these details for this purpose.",
    error: "Please agree so we can use your details to reply",
    otherLangs: "Need this notice in another Indian language? Email us and we will send it.",
  },
  hi: {
    title: "हम आपकी जानकारी का उपयोग कैसे करते हैं",
    collect: "हम क्या लेते हैं: आपका नाम, कंपनी, ईमेल, मोबाइल नंबर, आपकी आवश्यकता और संदेश, और आपके द्वारा जोड़ी गई फ़ाइल।",
    why: "क्यों: केवल इस पूछताछ का उत्तर देने और कोटेशन तैयार करने के लिए।",
    rights: "आप कभी भी सहमति वापस ले सकते हैं, या अपना डेटा देखने, सुधारने या हटाने का अनुरोध कर सकते हैं:",
    withdraw: "गोपनीयता अनुरोध फ़ॉर्म",
    complain: "यदि आप हमारे उत्तर से संतुष्ट नहीं हैं, तो आप 13 मई 2027 से भारतीय डेटा संरक्षण बोर्ड (Data Protection Board of India) से शिकायत कर सकते हैं।",
    full: "पूरी गोपनीयता सूचना (अंग्रेज़ी में)",
    agree: "मेरी आयु 18 वर्ष या उससे अधिक है और मैं सहमति देता/देती हूँ कि ADD MET Surface Technology इस उद्देश्य के लिए इस जानकारी का उपयोग कर सकती है।",
    error: "कृपया सहमति दें ताकि हम आपको उत्तर दे सकें",
    otherLangs: "यह सूचना किसी अन्य भारतीय भाषा में चाहिए? हमें ईमेल करें, हम भेज देंगे।",
  },
  mr: {
    title: "आम्ही तुमची माहिती कशी वापरतो",
    collect: "आम्ही काय घेतो: तुमचे नाव, कंपनी, ईमेल, मोबाइल नंबर, तुमची गरज आणि संदेश, आणि तुम्ही जोडलेली फाइल.",
    why: "कशासाठी: फक्त या चौकशीला उत्तर देण्यासाठी आणि कोटेशन तयार करण्यासाठी.",
    rights: "तुम्ही कधीही संमती मागे घेऊ शकता, किंवा तुमचा डेटा पाहण्याची, दुरुस्त करण्याची किंवा हटवण्याची विनंती करू शकता:",
    withdraw: "गोपनीयता विनंती फॉर्म",
    complain: "आमच्या उत्तराने तुमचे समाधान झाले नाही, तर तुम्ही 13 मे 2027 पासून भारतीय डेटा संरक्षण मंडळाकडे (Data Protection Board of India) तक्रार करू शकता.",
    full: "संपूर्ण गोपनीयता सूचना (इंग्रजीत)",
    agree: "माझे वय 18 वर्षे किंवा त्याहून अधिक आहे आणि ADD MET Surface Technology ने या कारणासाठी ही माहिती वापरण्यास मी संमती देतो/देते.",
    error: "आम्ही उत्तर देऊ शकू यासाठी कृपया संमती द्या",
    otherLangs: "ही सूचना इतर भारतीय भाषेत हवी आहे? आम्हाला ईमेल करा, आम्ही पाठवू.",
  },
};
