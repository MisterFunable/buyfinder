import { shops } from './shopsClient'
import shopifyCountries from './storeCountries.json'
import type { Store } from '../types/Store'

// The store index at /stores. A store belongs here even when Buyfinder can't search it.
// Write only what the store's own pages say, with `source` pointing at the page. When they
// don't settle a country, leave it out: the page then tells people to ask first.
// storeCountries.json has the exact lists that Shopify stores publish, and wins over `to`.
export const STORES_CHECKED = 'December 2026'

const LATIN_AMERICA_BBTS = ['AR', 'BO', 'BR', 'CL', 'CO', 'CR', 'EC', 'SV', 'GT', 'GY', 'HN', 'MX', 'NI', 'PA', 'PY', 'PE', 'SR', 'UY']

const LIST: Store[] = [
  // Japan
  { name: 'AmiAmi', url: 'https://www.amiami.com', country: 'JP', reach: 'all', notTo: ['CU', 'KP', 'RU', 'SY'], kinds: ['used'], mfcPartner: true, source: 'https://support.amiami.com/hc/en-us/articles/360048840471-Available-Shipping-method-table-by-country' },
  { name: 'HobbyLink Japan', url: 'https://www.hlj.com', country: 'JP', reach: 'unclear', note: 'Its shipping page has a country picker.', source: 'https://hlj.com/shipping-from-hobbylink-japan' },
  { name: 'Hobby Search', url: 'https://www.1999.co.jp/eng/', country: 'JP', reach: 'unclear', mfcPartner: true, note: 'Its FAQ has a list of countries.', source: 'https://1999.co.jp/eng/faq' },
  { name: 'Solaris Japan', url: 'https://solarisjapan.com', country: 'JP', reach: 'worldwide', to: ['CL', 'AR', 'BR', 'CO', 'CR', 'EC', 'PA', 'PE', 'PY', 'SV', 'HN', 'NI', 'UY'], notTo: ['AG', 'BS', 'BZ', 'BO', 'CU', 'GD', 'GT', 'GY', 'HT', 'KN', 'LC', 'VC', 'VE'], kinds: ['used'], mfcPartner: true, source: 'https://solarisjapan.zendesk.com/hc/en-us/articles/900000466066' },
  { name: 'Good Smile Shop', url: 'https://goodsmileshop.com', country: 'JP', reach: 'unclear', to: ['JP', 'TW', 'US', 'CA', 'MX'], source: 'https://www.goodsmile.com/en/usersguide04' },
  { name: 'Tokyo Otaku Mode', url: 'https://otakumode.com/shop', country: 'JP', reach: 'worldwide', goodSmilePartner: true, note: 'Has sent orders to more than 150 countries, from Japan and North America.', source: 'https://otakumode.com/shop/guide' },
  { name: 'Mandarake', url: 'https://order.mandarake.co.jp/order/', country: 'JP', reach: 'worldwide', kinds: ['used'], note: 'Shipping methods depend on the country.', source: 'https://earth.mandarake.co.jp/help/en/shipping_options-en.html' },
  { name: 'CDJapan', url: 'https://www.cdjapan.co.jp', country: 'JP', reach: 'unclear', to: ['US', 'AU', 'HK', 'KR', 'MY', 'PH', 'SG', 'TW', 'TH', 'VN', 'ID'], mfcPartner: true, source: 'https://www.cdjapan.co.jp/guide/help/shipping/ECMS' },
  { name: 'Nin-Nin-Game', url: 'https://www.nin-nin-game.com/en/', country: 'JP', reach: 'worldwide', mfcPartner: true, note: 'Checkout shows the methods for your address.', source: 'https://www.nin-nin-game.com/en/content/1-delivery' },
  { name: 'Hobby Genki', url: 'https://hobby-genki.com', country: 'JP', reach: 'worldwide', mfcPartner: true, source: 'https://hobby-genki.com/en/content/1-delivery' },
  { name: 'Meccha Japan', url: 'https://meccha-japan.com', country: 'JP', reach: 'unclear', mfcPartner: true },
  { name: 'Ninoma', url: 'https://ninoma.com', country: 'JP', reach: 'worldwide', kinds: ['used'], mfcPartner: true, note: 'Germany only by FedEx for now.', source: 'https://ninoma.com/pages/payments-shipping-methods' },
  { name: 'animota', url: 'https://animota.net', country: 'JP', reach: 'worldwide', notTo: ['DE'], kinds: ['used'], mfcPartner: true, note: 'Orders to Germany are paused.', source: 'https://animota.net/pages/shipping-policy' },
  { name: 'Achoon-ya', url: 'https://achoon-ya.com', country: 'JP', reach: 'worldwide', notTo: ['EU'], mfcPartner: true, note: 'The EU is paused because of new customs rules.', source: 'https://achoon-ya.com/pages/shipping-information' },
  { name: 'Akiba Hobby', url: 'https://shop.akbh.jp', country: 'JP', reach: 'unclear', to: ['CL', 'AR', 'BR', 'CO', 'MX', 'PE'], source: 'https://shop.akbh.jp/pages/international-shipping-fees' },
  { name: 'Plaza Japan', url: 'https://www.plazajapan.com', country: 'JP', reach: 'unclear', mfcPartner: true, note: 'Ships abroad from Japan, without a list on its home page.', source: 'https://www.plazajapan.com/ordering-information/' },
  { name: 'Animate', url: 'https://www.animate.shop', country: 'JP', reach: 'worldwide', to: ['US', 'CA', 'GB', 'EU', 'CH', 'NO', 'AU', 'NZ', 'SG', 'HK', 'TW', 'KR', 'CN', 'PH', 'MY', 'SA', 'IL', 'MX', 'BR'], note: 'Every other country has one flat rate.', source: 'https://www.animate.shop/pages/shipping-rates' },
  { name: 'Okini Land', url: 'https://okini.land', country: 'JP', reach: 'worldwide', source: 'https://okini.land/en/content/1-delivery' },
  { name: 'Japan Figure', url: 'https://japan-figure.com', country: 'JP', reach: 'worldwide', notTo: ['BR', 'HR', 'MX'], note: 'Orders to Mexico, Brazil and Croatia may be cancelled.', source: 'https://japan-figure.com/policies/shipping-policy' },
  { name: 'Nippon Figures', url: 'https://nipponfigures.com', country: 'JP', reach: 'worldwide', mfcPartner: true, source: 'https://nipponfigures.com/pages/about-us' },
  { name: 'AniMeEon', url: 'https://www.animeeon.com', country: 'JP', reach: 'listed', to: ['US', 'CA', 'MX', 'TW', 'HK', 'KR', 'TH'], mfcPartner: true, source: 'https://support.animeeon.com/hc/en-us/articles/4937600661278' },
  { name: 'JFigure', url: 'https://www.jfigure.com', country: 'JP', reach: 'unclear', mfcPartner: true, note: 'Checkout has a shipping estimator by country.', source: 'https://www.jfigure.com/index.php?main_page=shippinginfo' },
  { name: 'Goods Republic', url: 'https://goodsrepublic.com', country: 'JP', reach: 'unclear', kinds: ['used'], mfcPartner: true },
  { name: 'LapinNoir.JP', url: 'https://lapinnoir-jp.t-ark.biz', country: 'JP', reach: 'unclear', mfcPartner: true },
  { name: 'Big In Japan', url: 'https://www.biginjap.com', country: 'JP', reach: 'unclear' },
  { name: 'JumpIchiban', url: 'https://jumpichiban.com', country: 'JP', reach: 'unclear' },
  { name: 'Anime NPC', url: 'https://animenpc.com', country: 'JP', reach: 'unclear' },
  { name: 'Prime 1 Studio', url: 'https://www.prime1studio.com', country: 'JP', reach: 'unclear', kinds: ['resin'], note: 'Licensed statues. Checkout shows the methods for your country.', source: 'https://www.prime1studio.com/shipping-and-handling.html' },

  // Buying services
  { name: 'Buyee', url: 'https://buyee.jp', country: 'JP', reach: 'unclear', kinds: ['proxy'], mfcPartner: true, source: 'https://faq.buyee.jp/article/110?lang=en' },
  { name: 'Neokyo', url: 'https://neokyo.com', country: 'JP', reach: 'worldwide', kinds: ['proxy'], mfcPartner: true, note: 'Shipping methods depend on the country.', source: 'https://www.neokyo.com/shipping' },
  { name: 'Doorzo', url: 'https://www.doorzo.com', country: 'JP', reach: 'unclear', to: ['TW', 'HK', 'SG', 'MY', 'PH', 'TH', 'VN', 'ID', 'KR', 'MO', 'CA', 'US', 'AU', 'NZ'], kinds: ['proxy'], mfcPartner: true, source: 'https://www.doorzo.com/pl/introduction/438' },

  // North America
  { name: 'Good Smile Shop US', url: 'https://www.goodsmileus.com', country: 'US', reach: 'unclear', to: ['US'] },
  { name: 'Kappa Hobby', url: 'https://www.kappahobby.com', country: 'US', reach: 'listed', to: ['US', 'CA', 'AU', 'FI', 'FR', 'DE', 'HK', 'IS', 'JP', 'NL', 'NZ', 'NO', 'DK', 'KR', 'ES', 'TW', 'SG', 'GB', 'PL', 'SE', 'CH', 'MX', 'BR', 'CL'], goodSmilePartner: true, source: 'https://www.kappahobby.com/pages/shipping-policy' },
  { name: 'Animate USA', url: 'https://animateusaonlineshop.com', country: 'US', reach: 'listed', to: ['US', 'CA'], goodSmilePartner: true, source: 'https://animateusaonlineshop.com/pages/faq' },
  { name: 'Big Bad Toy Store', url: 'https://www.bigbadtoystore.com', country: 'US', reach: 'worldwide', to: ['US', ...LATIN_AMERICA_BBTS], notTo: ['AM', 'BH', 'BY', 'BT', 'PF', 'DE', 'IQ', 'IL', 'JO', 'KW', 'LB', 'MM', 'NP', 'OM', 'PK', 'QA', 'RU', 'SA', 'TM', 'UA', 'AE', 'VE'], goodSmilePartner: true, note: 'Those are paused, and orders wait until shipping resumes.', source: 'https://www.bigbadtoystore.com/Help/CountriesWeService' },
  { name: 'Entertainment Earth', url: 'https://www.entertainmentearth.com', country: 'US', reach: 'unclear', to: ['US'], goodSmilePartner: true },
  { name: 'USA Gundam Store', url: 'https://www.usagundamstore.com', country: 'US', reach: 'listed', to: ['US'], mfcPartner: true, goodSmilePartner: true },
  { name: 'Eknight Media', url: 'https://www.eknightmedia.com', country: 'US', reach: 'worldwide', to: ['US'], goodSmilePartner: true, note: 'South America can take up to two months.', source: 'https://www.eknightmedia.com/shipping-payment' },
  { name: 'Akiba Soul', url: 'https://www.akibasoul.com', country: 'US', reach: 'unclear', to: ['US'], mfcPartner: true, note: 'The cart shows whether your country is one it ships to.', source: 'https://www.akibasoul.com/help/' },
  { name: 'Lunar Toy Store', url: 'https://www.lunartoystore.com', country: 'US', reach: 'unclear', to: ['US'], mfcPartner: true, source: 'https://support.lunartoystore.com/hc/en-us/categories/360004793034-Shipping' },
  { name: 'Nakama Toys', url: 'https://www.nakamatoys.com', country: 'US', reach: 'unclear', goodSmilePartner: true },
  { name: 'Purple Plum', url: 'https://www.animestuffstore.com', country: 'US', reach: 'unclear', goodSmilePartner: true },
  { name: 'Animeggroll', url: 'https://animeggroll.com', country: 'US', reach: 'unclear', goodSmilePartner: true },
  { name: 'Crunchyroll Store', url: 'https://store.crunchyroll.com', country: 'US', reach: 'unclear', to: ['US'], source: 'https://help.crunchyroll.com/hc/en-us/articles/21769440719508-Shipping-Policies' },
  { name: 'Super Anime Store', url: 'https://superanimestore.com', country: 'US', reach: 'unclear' },
  { name: 'Utopia Toys and Models', url: 'https://utopiatoysandmodels.com', country: 'US', reach: 'unclear' },
  { name: 'AnimeSeki', url: 'https://animeseki.com', country: 'US', reach: 'unclear', to: ['US'], source: 'https://animeseki.com/pages/shipping-policy' },
  { name: 'The Anime Throne', url: 'https://theanimethrone.com', country: 'US', reach: 'unclear', to: ['US'], source: 'https://theanimethrone.com/policies/shipping-policy' },
  { name: 'ToyShnip', url: 'https://www.toyshnip.com', country: 'US', reach: 'unclear', to: ['US'] },
  { name: 'Hobby Bee', url: 'https://hobby-bee.com', country: 'CA', reach: 'unclear', to: ['CA', 'US'], mfcPartner: true, goodSmilePartner: true, note: 'Other countries get a quote by email.', source: 'https://hobby-bee.com/pages/shipping' },
  { name: 'P-Rex Hobby', url: 'https://www.prexhobby.com', country: 'CA', reach: 'unclear', goodSmilePartner: true },
  { name: 'Ani Toy', url: 'https://anitoy.ca', country: 'CA', reach: 'unclear', to: ['CA', 'US'], goodSmilePartner: true, note: 'US orders go through anitoy.store.', source: 'https://anitoy.ca/pages/shipping' },
  { name: 'UniFig', url: 'https://unifigshop.com', country: 'CA', reach: 'unclear', to: ['CA', 'US'], source: 'https://unifigshop.com/policies/shipping-policy' },
  { name: 'Sino Hobby', url: 'https://sinohobby.ca', country: 'CA', reach: 'unclear', to: ['CA'] },

  // Latin America
  { name: 'La tienda de Richirocko', url: 'https://tienda.richirocko.com', country: 'CL', reach: 'listed', to: ['CL'], note: 'Pickup in Santiago Centro.', source: 'https://tienda.richirocko.com/como-comprar/' },
  { name: 'Irion Hobbies', url: 'https://www.irion.cl', country: 'CL', reach: 'listed', to: ['CL'], goodSmilePartner: true, note: 'Two shops in Santiago, with free pickup.', source: 'https://www.irion.cl' },
  { name: 'Burubox', url: 'https://burubox.cl', country: 'CL', reach: 'listed', to: ['CL'], source: 'https://burubox.cl/politicas/entrega' },
  { name: 'Kinue Store', url: 'https://kinuestore.cl', country: 'CL', reach: 'listed', to: ['CL'], source: 'https://kinuestore.cl/policies/shipping-policy' },
  { name: 'Región Geek', url: 'https://regiongeek.com', country: 'CL', reach: 'listed', to: ['CL'], note: 'Pickup in Valdivia.', source: 'https://regiongeek.com/policies/shipping-policy' },
  { name: 'Crownime', url: 'https://www.crownanime.com', country: 'CO', reach: 'unclear', to: ['CO', 'CL', 'MX', 'US', 'PE', 'EC', 'PA', 'AR', 'UY', 'BO'], note: 'Import duties are included in the price.', source: 'https://www.crownanime.com/figuras-anime-originales/chile' },
  { name: 'Geekon', url: 'https://geekon.com.ar', country: 'AR', reach: 'listed', to: ['AR'], source: 'https://geekon.com.ar/preguntas-frecuentes/' },
  { name: 'Battousalem Shop', url: 'https://www.battousalemshop.com.ar', country: 'AR', reach: 'listed', to: ['AR'], source: 'https://www.battousalemshop.com.ar/productos/nendoroid' },
  { name: 'Isekai Store', url: 'https://www.isekaiperu.com', country: 'PE', reach: 'listed', to: ['PE'], source: 'https://www.isekaiperu.com/como-comprar' },
  { name: 'Homidori', url: 'https://homidori.com', country: 'PE', reach: 'listed', to: ['PE'], source: 'https://homidori.com/preguntas-frecuentes/' },
  { name: 'Koko Station', url: 'https://kokostation.com', country: 'PE', reach: 'listed', to: ['PE'], source: 'https://kokostation.com/tarifas-de-envio/' },
  { name: 'Akibara Xpress', url: 'https://akibaraxpress.com', country: 'MX', reach: 'listed', to: ['MX'], goodSmilePartner: true, source: 'https://akibaraxpress.com' },
  { name: 'Sonho Geek', url: 'https://www.sonhogeek.com.br', country: 'BR', reach: 'unclear', to: ['BR'], source: 'https://www.sonhogeek.com.br/envio' },
  { name: 'Action New', url: 'https://www.actionnew.com.br', country: 'BR', reach: 'unclear', to: ['BR'] },

  // Europe
  { name: 'Good Smile Europe', url: 'https://goodsmile-europe.com', country: 'EU', reach: 'unclear', to: ['EU', 'GB'], notTo: ['US', 'KR'], note: 'Its license covers only Europe, the Middle East and Africa.', source: 'https://goodsmileeurope.com/pages/frequently-asked-questions' },
  { name: 'Figuya', url: 'https://figuya.com/en', country: 'DE', reach: 'worldwide', notTo: ['BY', 'CU', 'IR', 'KP', 'RU', 'SY', 'US'], mfcPartner: true, goodSmilePartner: true, source: 'https://figuya.com/en/shipping' },
  { name: 'tsoto.net', url: 'https://tsoto.net', country: 'DE', reach: 'unclear', mfcPartner: true },
  { name: 'Yorokonde', url: 'https://www.yorokonde.de', country: 'DE', reach: 'unclear' },
  { name: 'iXu Deviance', url: 'https://www.ixudeviance.com', country: 'FR', reach: 'unclear' },
  { name: 'Kyoto Shop', url: 'https://www.kyotoshop.fr', country: 'FR', reach: 'unclear', to: ['FR'], source: 'https://www.kyotoshop.fr/en-int' },
  { name: 'Japan Sama', url: 'https://www.japan-sama.fr', country: 'FR', reach: 'unclear', to: ['FR', 'IT', 'BE', 'ES', 'DE'], source: 'https://www.japan-sama.fr/en' },
  { name: 'Mangatori', url: 'https://www.mangatori.fr', country: 'FR', reach: 'worldwide', to: ['FR', 'BE', 'LU', 'DE', 'ES', 'PT', 'IT', 'CH', 'GB'], source: 'https://www.mangatori.fr/content/1-livraison' },
  { name: 'Derive Figurine', url: 'https://www.derivefigurine.com', country: 'FR', reach: 'listed', to: ['FR', 'BE', 'DE', 'LU', 'NL', 'AT', 'ES', 'PT', 'EE', 'HU', 'LV', 'LT', 'CZ', 'SK', 'SI', 'PL', 'IT', 'DK', 'SE', 'GR', 'FI', 'CH'], source: 'https://www.derivefigurine.com/en/content/1-livraison' },
  { name: 'Archonia', url: 'https://www.archonia.com', country: 'BE', reach: 'unclear' },
  { name: 'Neko no Koe', url: 'https://www.nekonokoeshop.com', country: 'IT', reach: 'unclear' },
  { name: 'Anime Import', url: 'https://animeimport.it', country: 'IT', reach: 'unclear', goodSmilePartner: true },
  { name: 'Nihon Figures', url: 'https://www.nihonfigures.com', country: 'ES', reach: 'unclear', to: ['ES'], note: 'Says it ships to Europe, without a list.', source: 'https://www.nihonfigures.com' },
  { name: 'Kurogami', url: 'https://kurogami.com', country: 'ES', reach: 'unclear', to: ['ES'], source: 'https://kurogami.com/es/familia/figuras' },
  { name: 'MegaOtaku', url: 'https://www.megaotaku.com', country: 'ES', reach: 'listed', to: ['ES', 'PT', 'DE', 'FR', 'AT', 'BE', 'IT', 'LU', 'NL', 'GB', 'DK', 'HU', 'PL', 'CZ', 'SK', 'SI', 'EE', 'FI', 'IE', 'LV', 'LT', 'RO', 'SE', 'BG', 'HR', 'GR'], source: 'https://www.megaotaku.com/pagos-y-envios' },
  { name: 'La Frikilería', url: 'https://lafrikileria.com', country: 'ES', reach: 'unclear', to: ['ES'], note: 'Checkout shows whether your country is available.', source: 'https://lafrikileria.com/es/content/9-nuestros-ENVIOS' },
  { name: 'Finanime', url: 'https://finanime.fi/en/', country: 'FI', reach: 'listed', to: ['FI', 'SE', 'DK', 'LV', 'LT', 'EE', 'DE', 'BE', 'CZ', 'NL', 'AT', 'PL', 'BG', 'ES', 'LU', 'HU', 'HR', 'PT', 'SI', 'SK', 'NO', 'IE', 'GR', 'IT', 'MT', 'FR', 'RO'], goodSmilePartner: true, source: 'https://finanime.fi/en/ota-yhteytta/usein-kysyttya/' },
  { name: 'Kamiko', url: 'https://kamiko.se', country: 'SE', reach: 'unclear', to: ['SE', 'EU'], source: 'https://kamiko.se/pages/faq' },
  { name: 'Curibo', url: 'https://curibo.co.uk', country: 'GB', reach: 'unclear', to: ['GB'] },
  { name: 'Hobby Figures', url: 'https://hobbyfigures.co.uk', country: 'GB', reach: 'unclear', to: ['GB'], source: 'https://hobbyfigures.co.uk/pages/shipping-info' },
  { name: 'Anime Figures UK', url: 'https://animefigures.co.uk', country: 'GB', reach: 'worldwide', to: ['GB'], source: 'https://animefigures.co.uk' },
  { name: 'Gaijin Gadgets', url: 'https://gaijingadgets.com', country: 'GB', reach: 'unclear' },
  { name: 'AniFigz', url: 'https://anifigz.co.uk', country: 'GB', reach: 'unclear' },
  { name: 'Gamersheek', url: 'https://www.gamersheek.co.uk', country: 'GB', reach: 'unclear', goodSmilePartner: true },
  { name: 'Forbidden Planet', url: 'https://forbiddenplanet.com', country: 'GB', reach: 'unclear', goodSmilePartner: true },

  // Oceania
  { name: 'JapanToys', url: 'https://www.japantoys.com.au', country: 'AU', reach: 'listed', to: ['AU'] },
  { name: 'Anime Kaika', url: 'https://www.kaika.com.au', country: 'AU', reach: 'unclear', goodSmilePartner: true },
  { name: 'Mega Culture', url: 'https://www.megaculture.com.au', country: 'AU', reach: 'unclear', goodSmilePartner: true },
  { name: 'Anime Town', url: 'https://www.animetown.com.au', country: 'AU', reach: 'unclear' },
  { name: 'Sugoi', url: 'https://sugoi.shop', country: 'AU', reach: 'worldwide', to: ['AU', 'NZ'], source: 'https://sugoi.shop/policies/shipping-policy' },
  { name: 'Sugotoys', url: 'https://sugotoys.com.au', country: 'AU', reach: 'unclear' },
  { name: 'Aki Momo', url: 'https://akimomo.com', country: 'AU', reach: 'unclear' },
  { name: 'Otakumart', url: 'https://otakumart.co.nz', country: 'NZ', reach: 'unclear', to: ['NZ'], goodSmilePartner: true, source: 'https://otakumart.co.nz/pages/shipping-information' },
  { name: 'Mighty Ape', url: 'https://www.mightyape.co.nz', country: 'NZ', reach: 'unclear', goodSmilePartner: true },
  { name: 'Treasure Trip', url: 'https://www.treasuretrip.co.nz', country: 'NZ', reach: 'unclear', goodSmilePartner: true },

  // Rest of Asia and the Middle East
  { name: 'Otaku House', url: 'https://shop.otakuhouse.com', country: 'SG', reach: 'unclear', goodSmilePartner: true },
  { name: 'La Tendo', url: 'https://www.facebook.com/Latendo', country: 'SG', reach: 'unclear', goodSmilePartner: true },
  { name: 'Kyou Hobby Shop', url: 'https://kyou.id', country: 'ID', reach: 'unclear', goodSmilePartner: true },
  { name: 'My Oshi Store', url: 'https://myoshistore.in', country: 'IN', reach: 'unclear', goodSmilePartner: true },
  { name: 'Fatcat Collectibles', url: 'https://fatcatcollectibles.in', country: 'IN', reach: 'unclear' },
  { name: 'Hubbyte Toy Store', url: 'https://hubbytetoystore.com', country: 'PH', reach: 'listed', to: ['PH'] },
  { name: 'Hobility', url: 'https://www.hobility.com', country: 'MY', reach: 'unclear', goodSmilePartner: true },
  { name: 'Plamo Village', url: 'https://www.plamovillage.com', country: 'TH', reach: 'unclear', goodSmilePartner: true },
  { name: 'The Little Things', url: 'https://littlethingsme.com', country: 'AE', reach: 'unclear', goodSmilePartner: true },
  { name: 'Insiderjoy', url: 'https://insiderjoy.com', country: 'CN', reach: 'worldwide', to: ['US', 'CA', 'AU'], mfcPartner: true, note: 'Works as an agent, so stock isn\'t guaranteed.', source: 'https://insiderjoy.com/pages/shipping-and-return' },
  { name: 'Exfigure', url: 'https://exfigure.com', country: null, reach: 'worldwide', to: ['US', 'EU'], mfcPartner: true, source: 'https://exfigure.com/pages/shipping-policy' },

  // Resin statues
  { name: 'Fanatic Anime Store', url: 'https://www.fanaticanimestore.com', country: null, reach: 'unclear', kinds: ['resin'] },
  { name: 'Orzgk', url: 'https://orzgk.com', country: null, reach: 'unclear', kinds: ['resin'] },
  { name: 'FavorGK', url: 'https://favorgk.com', country: null, reach: 'unclear', kinds: ['resin'], source: 'https://favorgk.com/pages/shipping-policy' },
  { name: 'GK Figure Worldwide', url: 'https://www.gkfigureworldwide.com', country: null, reach: 'worldwide', to: ['US', 'CA', 'GB', 'AU', 'AR', 'BR', 'CL', 'PE', 'MX', 'PR', 'SA', 'AE', 'QA', 'KW', 'IL', 'CH', 'NO', 'IS', 'RS', 'UA', 'CY', 'MT', 'ZA', 'MU', 'TR', 'KZ', 'IN'], kinds: ['resin'], note: 'Chile, Argentina, Brazil, Mexico and Peru only by express, which costs more.', source: 'https://www.gkfigureworldwide.com/country-list' },
  { name: 'GK Loot', url: 'https://www.gkloot.com', country: null, reach: 'unclear', kinds: ['resin'] },
  { name: 'GK Anime Merch', url: 'https://www.gkanimerch.com', country: null, reach: 'worldwide', kinds: ['resin'], source: 'https://www.gkanimerch.com/shipping-policy' },
  { name: 'YesGK', url: 'https://yesgk.com', country: 'CN', reach: 'worldwide', kinds: ['resin'], source: 'https://yesgk.com/pages/shipping-policy' },
  { name: 'ClubHouse Statues', url: 'https://www.clubhousestatues.com', country: 'IT', reach: 'worldwide', to: ['EU', 'US', 'AU', 'CA'], kinds: ['resin'], source: 'https://www.clubhousestatues.com/faq-shipping-delivery/' },
  { name: 'Mumu Joytoy Shop', url: 'https://mumujoytoyshop.com', country: 'US', reach: 'worldwide', kinds: ['resin'], source: 'https://mumujoytoyshop.com/pages/return-and-exchange-policy' },
  { name: 'Iron Studios', url: 'https://ironstudios.com', country: 'BR', reach: 'worldwide', kinds: ['resin'], note: 'Licensed statues.', source: 'https://ironstudios.com/pages/international-shipping-policies' },
  { name: 'Oniri Creations', url: 'https://oniri-creations.com', country: 'FR', reach: 'unclear', kinds: ['resin'], note: 'Licensed statues.' },
  { name: 'Tsume', url: 'https://tsume-art.com', country: 'LU', reach: 'unclear', kinds: ['resin'], note: 'Licensed statues.' }
]

export const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '')

const searchedHosts = new Set(Object.values(shops).map(({ url }) => hostOf(url)))
const listedHosts = new Set(LIST.map(({ url }) => hostOf(url)))
const countriesOf = shopifyCountries as { [host: string]: string }

export const isSearched = (store: Store) => searchedHosts.has(hostOf(store.url))

// A shop that Buyfinder starts to search shows up here by itself, even before it has an entry above
const fromSearch: Store[] = Object.values(shops)
  .filter(({ url }) => !listedHosts.has(hostOf(url)))
  .map(({ name, url, country, canShipTo, isDomesticOnly }) => ({ name, url, country: country === 'global' ? null : country, reach: canShipTo || isDomesticOnly ? 'listed' : 'unclear', to: canShipTo || (isDomesticOnly ? [country] : undefined) }))

export const stores: Store[] = [...LIST, ...fromSearch].map(store => {
  const codes = countriesOf[hostOf(store.url)]

  if (!codes) return store

  const to = codes.split(' ')

  // "*" is Shopify's rest of the world: the shop didn't name those countries, so they stay a question
  return to.includes('*')
    ? { ...store, reach: store.reach === 'worldwide' ? 'worldwide' : 'unclear', to: [...new Set([...(store.to || []), ...to.filter(code => code !== '*')])] }
    : { ...store, reach: 'listed', to }
})

const byHost = new Map(stores.map(store => [hostOf(store.url), store]))

export const storeOf = (shop: string) => byHost.get(hostOf(shops[shop].url))!
