import type { ShopsClient } from '../types/Shops'
import { ENABLED_SHOPS } from './enabledShops'

const allShops: ShopsClient = {
  amiami: {
    name: "AmiAmi",
    url: "https://www.amiami.com",
    currency: "JPY",
    country: "JP",
    restockPotential: true,
    searchByJAN: true
  },
  amiamijp: {
    name: "AmiAmi JP",
    url: "https://slist.amiami.jp",
    isDomesticOnly: true,
    currency: "JPY",
    country: "JP",
    restockPotential: true,
    searchByJAN: true
  },
  rakuten: {
    name: "Rakuten",
    url: "https://search.rakuten.co.jp",
    country: "JP",
    currency: "JPY",
    isDomesticOnly: true,
    isAccurate: false,
    bootlegWarning: true,
    restockPotential: true,
    searchByJAN: true
  },
  tom: {
    name: "Tokyo Otaku Mode",
    url: "https://otakumode.com",
    currency: "USD",
    country: "US",
    shippingWarning: true,
    isAccurate: false,
    searchByJAN: false
  },
  mandarake: {
    name: "Mandarake",
    url: "https://order.mandarake.co.jp",
    currency: "JPY",
    country: "JP",
    isAccurate: false,
    siteIsBrokenNotice: 'Site has a bug where some people cannot access the website. Try visiting this url first to fix it: https://ekizo.mandarake.co.jp/auction/item/indexEn.html',
    restockPotential: true,
    searchByJAN: false
  },
  lashinbang: {
    name: "Lashinbang",
    url: "https://shop.lashinbang.com",
    currency: "JPY",
    country: "JP",
    isDomesticOnly: true,
    restockPotential: true,
    searchByJAN: true
  },
  hobbysearch: {
    name: "Hobby Search",
    url: "https://1999.co.jp",
    currency: "JPY",
    country: "JP",
    searchByJAN: true
  },
  hobbylinkjapan: {
    name: "Hobby Link Japan",
    url: "https://www.hlj.com",
    currency: "JPY",
    country: "JP",
    exchangeRatesWarning: true,
    searchByJAN: true
  },
  biginjapan: {
    name: "Big In Japan",
    url: "https://www.biginjap.com",
    currency: "JPY",
    country: "JP",
    searchByJAN: true
  },
  mfc: {
    name: "MyFigureCollection",
    url: "https://myfigurecollection.net",
    currency: "USD",
    country: "global",
    restockPotential: true,
    accountWarning: true,
    nsfwBlock: true,
    searchByJAN: true
  },
  goodsmileshop: {
    name: "Good Smile Shop",
    url: "https://goodsmileshop.com",
    currency: "JPY",
    country: "JP",
    isAccurate: false,
    stockStatusWarning: true,
    searchByJAN: false
  },
  goodsmileshopus: {
    name: "Good Smile Shop US",
    url: "https://www.goodsmileus.com",
    currency: "USD",
    country: "US",
    canShipTo: ["US", "CA"],
    isAccurate: false,
    searchByJAN: true
  },
  goodsmileshopeu: {
    name: "Good Smile Shop EU",
    url: "https://goodsmile-europe.com",
    currency: "EUR",
    country: "EU",
    canShipTo: ["EU"],
    // inStockWishlistWarning: true,
    // isAccurate: false,
    searchByJAN: true
  },
  kotobukiya: {
    name: "Kotobukiya",
    url: "https://shop.kotobukiya.co.jp",
    country: "JP",
    currency: "JPY",
    isDomesticOnly: true,
    searchByJAN: true
  },
  aniplex: {
    name: "Aniplex+",
    url: "https://www.aniplexplus.com",
    currency: "JPY",
    country: "JP",
    isDomesticOnly: true,
    searchByJAN: false
  },
  native: {
    name: "Native Store",
    url: "https://native-store.net",
    currency: "JPY",
    country: "JP",
    searchByJAN: false
  },
  cdjapan: {
    name: "CDJapan",
    url: "https://www.cdjapan.co.jp",
    currency: "JPY",
    country: "JP",
    searchByJAN: true
  },
  // playasia: {
  //   name: "Play-Asia",
  //   url: "https://www.play-asia.com",
  //   currency: "JPY",
  //   country: "HK",
  //   locationPriceWarning: true,
  //   searchByJAN: true
  // },
  solarisjapan: {
    name: "Solaris Japan",
    url: "https://solarisjapan.com",
    currency: "USD",
    country: "JP",
    restockPotential: true,
    searchByJAN: true
  },
  jfigure: {
    name: "JFigure",
    url: "https://www.jfigure.com/",
    currency: "JPY",
    country: "JP",
    restockPotential: true,
    searchByJAN: true
  },
  ninoma: {
    name: "Ninoma",
    url: "https://ninoma.com",
    currency: "JPY",
    country: "JP",
    isAccurate: false,
    searchByJAN: true
  },
  ninningame: {
    name: "Nin Nin Game",
    url: "https://www.nin-nin-game.com",
    currency: "JPY",
    country: "JP",
    exchangeRatesWarning: true,
    restockPotential: true,
    searchByJAN: true
  },
  hobbygenki: {
    name: "Hobby Genki",
    url: "https://hobby-genki.com",
    currency: "JPY",
    country: "JP",
    exchangeRatesWarning: true,
    searchByJAN: true
  },
  animate: {
    name: "Animate",
    url: "https://www.animate.shop",
    currency: "JPY",
    country: "JP",
    isAccurate: false,
    searchByJAN: true
  },
  animatejp: {
    name: "Animate Japan",
    url: "https://www.animate-onlineshop.jp",
    currency: "JPY",
    country: "JP",
    canShipTo: ["JP"],
    searchByJAN: true
  },
  animateus: {
    name: "Animate USA",
    url: "https://animateusaonlineshop.com",
    currency: "USD",
    country: "US",
    canShipTo: ["US", "CA"],
    searchByJAN: true
  },
  ixudeviance: {
    name: "iXu Deviance",
    url: "https://www.ixudeviance.com",
    currency: "EUR",
    country: "FR",
    isAccurate: false,
    searchByJAN: true
  },
  surugaya: {
    name: "Suruga-Ya Japan",
    url: "https://www.suruga-ya.jp",
    currency: "JPY",
    country: "JP",
    canShipTo: ["JP"],
    restockPotential: true,
    searchByJAN: true
  },
  surugayaen: {
    name: "Suruga-Ya Global",
    url: "https://www.suruga-ya.com",
    currency: "JPY",
    country: "JP",
    restockPotential: true,
    searchByJAN: true
  },
  // japamo: {
  //   name: "Japamo",
  //   url: "https://japamo.com",
  //   currency: "USD",
  //   country: "JP",
  //   restockPotential: true
  // },
  akibasoul: {
    name: "Akiba Soul",
    url: "https://www.akibasoul.com",
    currency: "USD",
    country: "US",
    restockPotential: true,
    searchByJAN: true
  },
  okiniland: {
    name: "Okini Land",
    url: "https://okini.land",
    currency: "USD",
    country: "JP",
    restockPotential: true,
    searchByJAN: true
  },
  crunchyroll: {
    name: "Crunchyroll",
    url: "https://store.crunchyroll.com",
    currency: "USD",
    country: "US",
    searchByJAN: true
  },
  akibahobby: {
    name: "Akiba Hobby",
    url: "https://shop.akbh.jp",
    currency: "JPY",
    country: "JP",
    exchangeRatesWarning: true,
    restockPotential: true,
    searchByJAN: true
  },
  amazonjp: {
    name: "Amazon Japan",
    url: "https://www.amazon.co.jp",
    currency: "JPY",
    country: "JP",
    bootlegWarning: true,
    shippingWarning: true,
    restockPotential: true,
    reportShopOnly: true,
    searchByJAN: true
  },
  amazonus: {
    name: "Amazon US",
    url: "https://www.amazon.com",
    currency: "USD",
    country: "US",
    bootlegWarning: true,
    shippingWarning: true,
    restockPotential: true,
    reportShopOnly: true,
    searchByJAN: true
  },
  hobbybee: {
    name: "Hobby Bee",
    url: "https://hobby-bee.com",
    currency: "CAD",
    country: "CA",
    searchByJAN: true
  },
  nekonokoe: {
    name: "Neko no Koe",
    url: "https://www.nekonokoeshop.com",
    currency: "EUR",
    country: "IT",
    searchByJAN: true
  },
  // otakuplanete: {
  //   name: "Otaku-Planète",
  //   url: "https://www.otaku-planete.com",
  //   currency: "EUR",
  //   country: "FR",
  //   searchByJAN: true
  // },
  // animegamieu: {
  //   name: "Animegami EU",
  //   url: "https://animegami.eu",
  //   country: "PT",
  //   currency: "EUR"
  // },
  // animegamiuk: {
  //   name: "Animegami UK",
  //   url: "https://animegami.co.uk",
  //   country: "GB",
  //   currency: "GBP"
  // },
  archonia: {
    name: "Archonia",
    url: "https://www.archonia.com",
    country: "BE",
    currency: "EUR",
    searchByJAN: true
  },
  // lacitedesnuages: {
  //   name: "La Cité des Nuages",
  //   url: "https://www.lacitedesnuages.be",
  //   country: "BE",
  //   currency: "EUR",
  //   searchByJAN: true
  // },
  mecchajapan: {
    name: "Meccha Japan",
    url: "https://meccha-japan.com",
    country: "JP",
    currency: "JPY",
    locationPriceWarning: true,
    searchByJAN: true
  },
  plazajapan: {
    name: "Plaza Japan",
    url: "https://www.plazajapan.com",
    currency: "JPY",
    country: "JP",
    searchByJAN: true
  },
  jungle: {
    name: "Jungle",
    url: "https://jungle-scs-ensale.com",
    currency: "JPY",
    country: "JP",
    restockPotential: true,
    searchByJAN: true
  },
  // animeexport: {
  //   name: "Anime Export",
  //   url: "https://www.anime-export.com",
  //   currency: "JPY",
  //   country: "JP",
  //   isAccurate: false
  // },
  animota: {
    name: "animota",
    url: "https://animota.net",
    currency: "JPY",
    country: "JP",
    restockPotential: true,
    isAccurate: false,
    exchangeRatesWarning: true,
    searchByJAN: true
  },
  figuya: {
    name: "Figuya",
    url: "https://figuya.com",
    country: "DE",
    currency: "EUR",
    // isAccurate: false,
    searchByJAN: true
  },
  yorokonde: {
    name: "Yorokonde",
    url: "https://www.yorokonde.de",
    country: "DE",
    currency: "EUR",
    isAccurate: false,
    searchByJAN: false
  },
  bigbadtoystore: {
    name: "Big Bad Toy Store",
    url: "https://www.bigbadtoystore.com",
    country: "US",
    currency: "USD",
    isAccurate: false,
    searchByJAN: false
  },
  // globalfreaks: {
  //   name: "Global Freaks",
  //   url: "https://www.global-freaks.com",
  //   country: "ES",
  //   currency: "EUR",
  //   locationPriceWarning: true
  // },
  // kyodaietaniki: {
  //   name: "Kyodai & Aniki",
  //   url: "https://www.kyodai-et-aniki.com",
  //   country: "FR",
  //   currency: "EUR",
  //   isAccurate: false
  // },
  sugotoys: {
    name: "Sugotoys",
    url: "https://sugotoys.com.au",
    country: "AU",
    currency: "AUD",
    isAccurate: true,
    searchByJAN: true
  },
  akimomo: {
    name: "Aki Momo",
    url: "https://akimomo.com",
    country: "AU",
    currency: "AUD",
    isAccurate: false,
    searchByJAN: true
  },
  // animecornerstore: {
  //   name: "The Anime Corner Store",
  //   url: "https://www.animecornerstore.com",
  //   country: "US",
  //   currency: "USD",
  //   isAccurate: true
  // },
  // animecornerstorepreowned: {
  //   name: "The Anime Corner Store Pre-Owned",
  //   url: "https://www.animecornerstore.com/prowbanfi.html",
  //   country: "US",
  //   currency: "USD",
  //   isAccurate: true
  // },
  yja: {
    name: "Yahoo! JAPAN Auction",
    url: "https://auctions.yahoo.co.jp",
    country: "JP",
    isDomesticOnly: true,
    currency: "JPY",
    isAccurate: false,
    bootlegWarning: true,
    restockPotential: true,
    searchByJAN: false
  },
  mercari: {
    name: "Mercari Japan",
    url: "https://jp.mercari.com",
    country: "JP",
    currency: "JPY",
    isDomesticOnly: true,
    isAccurate: false,
    bootlegWarning: true,
    restockPotential: true,
    searchByJAN: false
  },
  ebay: {
    name: "eBay",
    url: "https://www.ebay.com",
    country: "global",
    currency: "USD",
    bootlegWarning: true,
    restockPotential: true,
    searchByJAN: true
  },
  booth: {
    name: "BOOTH",
    url: "https://booth.pm",
    country: "JP",
    currency: "JPY",
    isAccurate: false,
    restockPotential: true,
    searchByJAN: false
  },
  tsoto: {
    name: "Tsoto.net",
    url: "https://tsoto.net",
    country: "DE",
    currency: "EUR",
    isAccurate: true,
    restockPotential: false,
    searchByJAN: true
  },
  japanfigure: {
    name: "Japan Figure",
    url: "https://japan-figure.com",
    currency: "JPY",
    country: "JP",
    isAccurate: false,
    searchByJAN: true
  },
  superanimestore: {
    name: "Super Anime Store",
    url: "https://superanimestore.com",
    currency: "USD",
    country: "US",
    isAccurate: false,
    searchByJAN: true
  },
  usagundamstore: {
    name: "USA Gundam Store",
    url: "https://www.usagundamstore.com",
    currency: "USD",
    country: "US",
    isDomesticOnly: true,
    isAccurate: false,
    searchByJAN: true
  },
  hobbyfigures: {
    name: "Hobby Figures",
    url: "https://hobbyfigures.co.uk",
    currency: "GBP",
    country: "GB",
    isAccurate: false,
    searchByJAN: true
  },
  japantoys: {
    name: "JapanToys",
    url: "https://www.japantoys.com.au",
    currency: "AUD",
    country: "AU",
    isDomesticOnly: true,
    isAccurate: false,
    searchByJAN: true
  },
  jumpichiban: {
    name: "JumpIchiban",
    url: "https://jumpichiban.com",
    currency: "EUR",
    country: "JP",
    isAccurate: false,
    searchByJAN: true
  },
  unifig: {
    name: "UniFig",
    url: "https://unifigshop.com",
    currency: "CAD",
    country: "CA",
    isAccurate: false,
    searchByJAN: true
  },
  utopia: {
    name: "Utopia Toys and Models",
    url: "https://utopiatoysandmodels.com",
    currency: "USD",
    country: "US",
    isAccurate: false,
    searchByJAN: true
  },
  fatcat: {
    name: "Fatcat Collectibles",
    url: "https://fatcatcollectibles.in",
    currency: "INR",
    country: "IN",
    isAccurate: false,
    searchByJAN: true
  },
  hubbyte: {
    name: "Hubbyte Toy Store",
    url: "https://hubbytetoystore.com",
    currency: "PHP",
    country: "PH",
    isDomesticOnly: true,
    isAccurate: false,
    searchByJAN: true
  },
  anifigz: {
    name: "AniFigz",
    url: "https://anifigz.co.uk",
    currency: "GBP",
    country: "GB",
    isAccurate: false,
    searchByJAN: false
  },
  irion: {
    name: "IRION",
    url: "https://www.irion.cl",
    currency: "CLP",
    country: "CL",
    isDomesticOnly: true,
    isAccurate: false,
    searchByJAN: true
  },
  kinue: {
    name: "Kinue Store",
    url: "https://kinuestore.cl",
    currency: "CLP",
    country: "CL",
    isDomesticOnly: true,
    isAccurate: false,
    searchByJAN: true
  },
  regiongeek: {
    name: "Región Geek",
    url: "https://regiongeek.com",
    currency: "CLP",
    country: "CL",
    isAccurate: false,
    searchByJAN: true
  },
  nipponfigures: {
    name: "Nippon Figures",
    url: "https://nipponfigures.com",
    currency: "USD",
    country: "JP",
    isAccurate: false,
    searchByJAN: true
  },
  exfigure: {
    name: "Exfigure",
    url: "https://exfigure.com",
    currency: "USD",
    country: "HK",
    isAccurate: false,
    searchByJAN: true
  },
  insiderjoy: {
    name: "Insiderjoy",
    url: "https://insiderjoy.com",
    currency: "USD",
    country: "CN",
    isAccurate: false,
    searchByJAN: true
  },
  kamiko: {
    name: "Kamiko",
    url: "https://kamiko.se",
    currency: "SEK",
    country: "SE",
    isAccurate: false,
    searchByJAN: true
  },
  gundamplanet: {
    name: "Gundam Planet",
    url: "https://www.gundamplanet.com",
    currency: "USD",
    country: "US",
    isDomesticOnly: true,
    isAccurate: false,
    searchByJAN: true
  },
  prexhobby: {
    name: "PREX Hobby",
    url: "https://www.prexhobby.com",
    currency: "CAD",
    country: "CA",
    canShipTo: ["CA", "US", "ID"],
    isAccurate: false,
    searchByJAN: true
  },
  myoshi: {
    name: "Myoshi Store",
    url: "https://myoshistore.in",
    currency: "INR",
    country: "IN",
    isDomesticOnly: true,
    isAccurate: false,
    searchByJAN: true
  },
  toynk: {
    name: "Toynk",
    url: "https://www.toynk.com",
    currency: "USD",
    country: "US",
    isAccurate: false,
    searchByJAN: true
  },
  megaculture: {
    name: "Mega Culture",
    url: "https://www.megaculture.com.au",
    currency: "AUD",
    country: "AU",
    isAccurate: false,
    searchByJAN: true
  },
  ironstudios: {
    name: "Iron Studios",
    url: "https://www.ironstudios.com",
    currency: "USD",
    country: "US",
    isAccurate: false,
    searchByJAN: true
  },
  gaijingadgets: {
    name: "Gaijin Gadgets",
    url: "https://gaijingadgets.com",
    currency: "GBP",
    country: "GB",
    isDomesticOnly: true,
    isAccurate: false,
    searchByJAN: true
  },
  curibo: {
    name: "Curibo",
    url: "https://curibo.co.uk",
    currency: "GBP",
    country: "GB",
    isAccurate: false,
    searchByJAN: true
  },
  akibaraxpress: {
    name: "Akibara Xpress",
    url: "https://akibaraxpress.com",
    currency: "MXN",
    country: "MX",
    isDomesticOnly: true,
    isAccurate: false,
    searchByJAN: true
  },
  otakumart: {
    name: "Otakumart",
    url: "https://otakumart.co.nz",
    currency: "NZD",
    country: "NZ",
    isAccurate: false,
    searchByJAN: true
  },
  sugoi: {
    name: "Sugoi",
    url: "https://sugoi.shop",
    currency: "AUD",
    country: "AU",
    isAccurate: false,
    searchByJAN: true
  },
  sinohobby: {
    name: "Sino Hobby",
    url: "https://sinohobby.ca",
    currency: "CAD",
    country: "CA",
    isAccurate: false,
    searchByJAN: true
  },
  theanimethrone: {
    name: "The Anime Throne",
    url: "https://theanimethrone.com",
    currency: "USD",
    country: "US",
    isAccurate: false,
    searchByJAN: true
  },
  animeseki: {
    name: "AnimeSeki",
    url: "https://animeseki.com",
    currency: "USD",
    country: "US",
    isDomesticOnly: true,
    isAccurate: false,
    searchByJAN: true
  },
  nakamatoys: {
    name: "Nakama Toys",
    url: "https://www.nakamatoys.com",
    currency: "USD",
    country: "US",
    isDomesticOnly: true,
    isAccurate: false,
    searchByJAN: true
  },
  toyarena: {
    name: "ToyArena",
    url: "https://www.toyarena.com",
    currency: "USD",
    country: "US",
    isAccurate: false,
    searchByJAN: true
  },
  otakuhouse: {
    name: "Otaku House",
    url: "https://shop.otakuhouse.com",
    currency: "SGD",
    country: "SG",
    isAccurate: false,
    searchByJAN: true
  },
  toycoin: {
    name: "ToyCoin",
    url: "https://www.toycoin.com.sg",
    currency: "SGD",
    country: "SG",
    isAccurate: false,
    searchByJAN: true
  },
  candytoyo: {
    name: "Candytoyo",
    url: "https://www.candytoyo.sg",
    currency: "SGD",
    country: "SG",
    isAccurate: false,
    searchByJAN: true
  },
  toyorgame: {
    name: "Toy Or Game",
    url: "https://toyorgame.com.sg",
    currency: "SGD",
    country: "SG",
    isDomesticOnly: true,
    isAccurate: false,
    searchByJAN: true
  },
  littlethings: {
    name: "The Little Things",
    url: "https://littlethingsme.com",
    currency: "AED",
    country: "AE",
    isAccurate: false,
    searchByJAN: true
  },
  extalia: {
    name: "Extalia Toys",
    url: "https://www.extaliatoys.com",
    currency: "IDR",
    country: "ID",
    isAccurate: false,
    searchByJAN: true
  },
  ohgatcha: {
    name: "Oh Gatcha",
    url: "https://ohgatcha.com",
    currency: "MYR",
    country: "MY",
    isAccurate: false,
    searchByJAN: true
  },
  ctbox: {
    name: "Collectors Toy Box",
    url: "https://www.ctboxmanila.com",
    currency: "PHP",
    country: "PH",
    isDomesticOnly: true,
    isAccurate: false,
    searchByJAN: true
  },
  geekon: {
    name: "Geekon",
    url: "https://geekon.com.ar",
    currency: "ARS",
    country: "AR",
    isDomesticOnly: true,
    isAccurate: false,
    searchByJAN: true
  },
  homidori: {
    name: "Homidori",
    url: "https://homidori.com",
    currency: "PEN",
    country: "PE",
    isDomesticOnly: true,
    isAccurate: false,
    searchByJAN: true
  },
  animefiguresuk: {
    name: "Anime Figures UK",
    url: "https://animefigures.co.uk",
    currency: "GBP",
    country: "GB",
    isAccurate: false,
    searchByJAN: true
  },
  animenpc: {
    name: "Anime NPC",
    url: "https://animenpc.com",
    currency: "USD",
    country: "JP",
    isAccurate: false,
    searchByJAN: true
  },
  achoonya: {
    name: "Achoon-ya",
    url: "https://achoon-ya.com",
    country: "JP",
    currency: "USD",
    isAccurate: true,
    restockPotential: false,
    searchByJAN: true
  },
  kappahobby: {
    name: "Kappa Hobby",
    url: "https://kappahobby.com",
    country: "US",
    currency: "USD",
    isAccurate: true,
    restockPotential: false,
    searchByJAN: true
  }
}

export const shops: ShopsClient = Object.fromEntries(ENABLED_SHOPS.map(shop => [shop, allShops[shop]]))
