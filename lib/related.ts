// Words that belong with a picture's group but aren't in the family's word list:
// the group's own name ("food" for roti, "liquid" for water) and common neighbours
// ("coffee" for milk, "दाल" for रोटी). Saying one of these is a related-word (meaning)
// mistake: the person knows what the thing is but can't reach the exact word.
// Only used to label mistakes for the summary and the therapist report; it never
// changes what counts as right. Keyed by the word's category, all three languages together.
// Keep each word in one group only, and out of the groups of the built-in words.

export const RELATED: Record<string, string[]> = {
  drink: [
    "beverage", "liquid", "juice", "coffee", "lassi", "buttermilk", "chaas", "soda", "cold drink", "sharbat", "coconut water",
    "पेय", "पीने की चीज़", "जूस", "कॉफ़ी", "लस्सी", "छाछ", "शरबत", "नारियल पानी", "सोडा",
    "पेय पदार्थ", "कॉफी", "ताक", "सरबत", "नारळ पाणी",
  ],
  food: [
    "food", "meal", "dal", "rice", "curry", "paratha", "puri", "khichdi", "chawal", "lunch", "dinner",
    "खाना", "भोजन", "दाल", "चावल", "पराठा", "पूरी", "खिचड़ी", "नाश्ता",
    "जेवण", "अन्न", "भात", "वरण", "आमटी", "पुरी", "खिचडी",
  ],
  health: [
    "doctor", "hospital", "injection", "syrup", "capsule", "bandage", "nurse", "ointment", "cream",
    "डॉक्टर", "अस्पताल", "इंजेक्शन", "सिरप", "पट्टी", "मरहम", "नर्स",
    "दवाखाना", "रुग्णालय", "मलम",
  ],
  fruit: [
    "fruit", "mango", "orange", "grapes", "guava", "papaya", "watermelon", "pomegranate",
    "फल", "आम", "संतरा", "अंगूर", "अमरूद", "पपीता", "तरबूज़", "अनार",
    "फळ", "आंबा", "संत्रं", "द्राक्षं", "पेरू", "कलिंगड", "डाळिंब",
  ],
  vegetable: [
    "vegetable", "sabzi", "sabji", "potato", "onion", "tomato", "brinjal", "carrot",
    "सब्ज़ी", "सब्जी", "आलू", "प्याज़", "टमाटर", "बैंगन", "गाजर",
    "भाजी", "बटाटा", "कांदा", "टोमॅटो", "वांगं",
  ],
  animal: [
    "animal", "pet", "bird", "cow", "dog", "cat",
    "जानवर", "पशु", "पक्षी", "गाय", "कुत्ता", "बिल्ली",
    "प्राणी", "कुत्रा", "मांजर", "पक्षी",
  ],
  furniture: [
    "furniture", "table", "sofa", "stool", "cot", "bench", "cupboard",
    "मेज़", "टेबल", "सोफ़ा", "सोफा", "पलंग", "खाट", "स्टूल", "अलमारी",
    "बाक", "कपाट",
  ],
  bath: [
    "towel", "shampoo", "mug", "comb", "toothpaste", "bathroom",
    "तौलिया", "शैम्पू", "मग", "कंघी", "टूथपेस्ट", "बाथरूम",
    "टॉवेल", "कंगवा", "न्हाणीघर",
  ],
  thing: [
    "thing", "object", "remote", "television", "torch", "wallet", "purse", "lock",
    "चीज़", "चीज", "सामान", "रिमोट", "टीवी", "टॉर्च", "बटुआ", "ताला",
    "वस्तू", "पाकीट", "कुलूप",
  ],
};
