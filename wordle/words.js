// Päťpísmenové slová pre Wordle súboj. Slovenčina a čeština bez diakritiky
// (píše sa na bežnej klávesnici, rovnako ako v známych online verziách).
const WORDS = {
  sk: [
    "AUTOR", "BAJKA", "BALIK", "BANAN", "BANKA", "BARAN", "BLESK", "BREZA", "BUBON", "BUDIK",
    "CESTA", "CUKOR", "DIVAN", "DOMOV", "DRAMA", "DVERE", "FARBA", "FIRMA", "FLASA", "HADIK",
    "HLAVA", "HOTEL", "HRACH", "HUDBA", "HUSLE", "JAZYK", "JEDLA", "JELEN", "KABAT", "KACKA",
    "KAKAO", "KAMEN", "KLADA", "KNIHA", "KOCUR", "KOKOS", "KOLAC", "KOMAR", "KOSIK", "KOZUB",
    "KRAVA", "KVETY", "LAMPA", "LAVKA", "LIPKA", "LISKA", "LISTY", "LODKA", "LOPTA", "MACKA",
    "MASLO", "MATKA", "MELON", "MESTO", "MOTOR", "MOTYL", "MRKVA", "MUCHA", "MYDLO", "MYSKA",
    "NOZIK", "OBLAK", "OBRAZ", "OPICA", "ORECH", "PALEC", "PARTA", "PAVUK", "PERIE", "PILOT",
    "POHAR", "POSTA", "RADIO", "RIEKA", "ROBOT", "RYBAR", "SALAS", "SALAT", "SANKY", "SIRUP",
    "SKALA", "SKOLA", "SLNKO", "SLOVO", "SOKOL", "SOMAR", "SRNKA", "STROM", "SUSED", "TANEC",
    "TEPLO", "TIGER", "TRAVA", "ULICA", "VAJCE", "VCELA", "VETER", "VLASY", "VLNKA", "VRANA",
    "ZAJAC", "ZAMOK", "ZEBRA", "ZLATO", "ZMIJA", "ZUBAR",
  ],
  cs: [
    "BALIK", "BANAN", "BANKA", "BLESK", "BUBEN", "BUDIK", "CESTA", "CHATA", "CHLEB", "DAREK",
    "DOMEK", "DOPIS", "DVERE", "HLAVA", "HLINA", "HOTEL", "HRNEC", "HRNEK", "HUDBA", "JELEN",
    "KAKAO", "KAMEN", "KLIKA", "KNIHA", "KOCKA", "KOKOS", "KOLAC", "KOMAR", "KOMIN", "KOREN",
    "KOZEL", "KRAVA", "KRIDA", "KVETY", "LAMPA", "LAVKA", "LISKA", "LISTY", "LODKA", "LOUKA",
    "LZICE", "MASLO", "MESIC", "MESTO", "MOTOR", "MOTYL", "MRAKY", "MRKEV", "MYSKA", "ORECH",
    "PANEV", "PISEK", "PISEN", "PILOT", "POSTA", "RADIO", "ROBOT", "SALAT", "SESIT", "SIRUP",
    "SKALA", "SKOLA", "SLOVO", "SRNKA", "STROM", "TALIR", "TANEC", "TIGER", "TRAVA", "TRIDA",
    "TUZKA", "ULICE", "VCELA", "VETEV", "ZAMEK", "ZEBRA", "ZIDLE", "ZMIJE",
  ],
  en: [
    "APPLE", "BEACH", "BOARD", "BRAVE", "BREAD", "BRICK", "CHAIR", "CHALK", "CLASS", "CLOCK",
    "CLOUD", "CRANE", "CREAM", "CROWN", "DANCE", "EAGLE", "EARTH", "FIELD", "FLAME", "GLASS",
    "GRAPE", "GRASS", "HAPPY", "HONEY", "HORSE", "HOUSE", "JUICE", "KNIFE", "LAUGH", "LEARN",
    "LEMON", "LIGHT", "MANGO", "MELON", "METAL", "MOUSE", "MOVIE", "MUSIC", "NIGHT", "OCEAN",
    "OLIVE", "ONION", "PAPER", "PASTA", "PEACH", "PIANO", "PIZZA", "PLANE", "PLANT", "PLATE",
    "QUEEN", "QUIET", "RADIO", "RIVER", "ROBOT", "SALAD", "SHARK", "SHEEP", "SMILE", "SMOKE",
    "SNAKE", "SPACE", "SPOON", "STAGE", "STEEL", "STONE", "STORM", "SUGAR", "SWEET", "SWORD",
    "TABLE", "TIGER", "TOAST", "TOWER", "TRAIL", "TRAIN", "TRUCK", "WATCH", "WATER", "WHALE",
    "WHEEL", "WRITE", "ZEBRA",
  ],
};
