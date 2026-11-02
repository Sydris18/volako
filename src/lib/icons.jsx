// Icônes Tabler (https://tabler.io/icons) : un nom court -> une icône.
// Les données (catégories, sources) ne stockent que le nom, ce qui reste léger dans Firestore :
// un nom déjà utilisé ne doit donc jamais être renommé ni retiré.
import {
  IconBuildingBank, IconCash, IconDeviceMobile, IconDeviceMobileMessage,
  IconToolsKitchen2, IconBus, IconHome, IconFirstAidKit, IconMovie, IconShoppingBag, IconReceipt, IconCoin, IconDots,
  IconUsers, IconBuildingChurch, IconBolt, IconDroplet, IconPhone, IconWifi, IconSchool, IconBabyCarriage,
  IconGift, IconHeart, IconCoffee, IconShirt, IconCar, IconTool, IconBarbell, IconPaw, IconPlane, IconTag,
  IconCreditCard, IconWallet, IconPigMoney, IconBriefcase, IconCoins,
  IconMotorbike, IconBike, IconScooter, IconGasStation, IconShip, IconTruck, IconKey, IconFlame, IconWashMachine,
  IconPlant, IconHammer, IconBed, IconBulb, IconBasket, IconBread, IconFish, IconMeat, IconApple, IconPizza,
  IconGlassFull, IconBeer, IconCookie, IconPill, IconBuildingHospital, IconDental, IconEyeglass, IconMoodKid,
  IconConfetti, IconBuildingMosque, IconFlower, IconHeartHandshake, IconMusic, IconBallFootball, IconDeviceGamepad2,
  IconDeviceTv, IconTicket, IconBook, IconScissors, IconSparkles, IconCamera, IconShoe, IconDiamond, IconDeviceLaptop,
  IconShoppingCart, IconBuildingStore, IconPackage, IconShieldCheck, IconReceiptTax, IconUmbrella, IconSwimming,
} from "@tabler/icons-react";

const ICONS = {
  bank: IconBuildingBank,
  cash: IconCash,
  mobile: IconDeviceMobile,
  mobileMessage: IconDeviceMobileMessage,
  food: IconToolsKitchen2,
  bus: IconBus,
  home: IconHome,
  health: IconFirstAidKit,
  movie: IconMovie,
  shopping: IconShoppingBag,
  receipt: IconReceipt,
  coin: IconCoin,
  dots: IconDots,
  family: IconUsers,
  church: IconBuildingChurch,
  electricity: IconBolt,
  water: IconDroplet,
  phone: IconPhone,
  internet: IconWifi,
  school: IconSchool,
  baby: IconBabyCarriage,
  gift: IconGift,
  heart: IconHeart,
  coffee: IconCoffee,
  clothes: IconShirt,
  car: IconCar,
  repair: IconTool,
  sport: IconBarbell,
  pet: IconPaw,
  travel: IconPlane,
  tag: IconTag,
  card: IconCreditCard,
  wallet: IconWallet,
  piggy: IconPigMoney,
  briefcase: IconBriefcase,
  coins: IconCoins,
  motorbike: IconMotorbike,
  bike: IconBike,
  scooter: IconScooter,
  fuel: IconGasStation,
  boat: IconShip,
  truck: IconTruck,
  key: IconKey,
  flame: IconFlame,
  laundry: IconWashMachine,
  plant: IconPlant,
  hammer: IconHammer,
  bed: IconBed,
  bulb: IconBulb,
  basket: IconBasket,
  bread: IconBread,
  fish: IconFish,
  meat: IconMeat,
  fruit: IconApple,
  pizza: IconPizza,
  drink: IconGlassFull,
  beer: IconBeer,
  snack: IconCookie,
  pill: IconPill,
  hospital: IconBuildingHospital,
  dental: IconDental,
  glasses: IconEyeglass,
  kid: IconMoodKid,
  party: IconConfetti,
  mosque: IconBuildingMosque,
  flower: IconFlower,
  solidarity: IconHeartHandshake,
  music: IconMusic,
  football: IconBallFootball,
  games: IconDeviceGamepad2,
  tv: IconDeviceTv,
  ticket: IconTicket,
  book: IconBook,
  hairdresser: IconScissors,
  beauty: IconSparkles,
  camera: IconCamera,
  shoe: IconShoe,
  jewel: IconDiamond,
  laptop: IconDeviceLaptop,
  cart: IconShoppingCart,
  store: IconBuildingStore,
  parcel: IconPackage,
  insurance: IconShieldCheck,
  tax: IconReceiptTax,
  umbrella: IconUmbrella,
  swim: IconSwimming,
};

// Icônes proposées pour les catégories personnalisées, rangées par thème (nom -> libellé lu par les lecteurs d'écran)
export const ICON_GROUPS = [
  { title: "Transport", icons: {
    motorbike: "Moto", scooter: "Scooter", bike: "Vélo", car: "Voiture", bus: "Bus", truck: "Camion",
    fuel: "Carburant", boat: "Bateau", travel: "Avion",
  } },
  { title: "Maison", icons: {
    home: "Maison", key: "Loyer", electricity: "Électricité", water: "Eau", flame: "Gaz, charbon", bulb: "Ampoule",
    laundry: "Lessive", repair: "Réparation", hammer: "Travaux", plant: "Jardin", bed: "Meubles", internet: "Internet",
  } },
  { title: "Nourriture", icons: {
    basket: "Marché", cart: "Supermarché", bread: "Pain", fish: "Poisson", meat: "Viande", fruit: "Fruits",
    pizza: "Restaurant", coffee: "Café", drink: "Boisson", beer: "Bière", snack: "Grignotage",
  } },
  { title: "Santé", icons: {
    pill: "Médicament", hospital: "Hôpital", dental: "Dentiste", glasses: "Lunettes", heart: "Santé",
  } },
  { title: "Famille et social", icons: {
    family: "Famille", baby: "Bébé", kid: "Enfant", school: "École", gift: "Cadeau", party: "Fête",
    church: "Église", mosque: "Mosquée", flower: "Cérémonie", solidarity: "Entraide", pet: "Animal",
  } },
  { title: "Loisirs et soins", icons: {
    music: "Musique", football: "Football", sport: "Sport", swim: "Piscine", games: "Jeux", tv: "Télé",
    ticket: "Sortie", book: "Livre", camera: "Photo", hairdresser: "Coiffeur", beauty: "Beauté", umbrella: "Vacances",
  } },
  { title: "Achats", icons: {
    clothes: "Vêtements", shoe: "Chaussures", jewel: "Bijoux", phone: "Téléphone", laptop: "Ordinateur",
    store: "Boutique", parcel: "Colis",
  } },
  { title: "Argent et travail", icons: {
    briefcase: "Travail", piggy: "Épargne", coins: "Pièces", wallet: "Portefeuille", insurance: "Assurance",
    tax: "Impôts", tag: "Autre",
  } },
];

// Toutes les icônes de catégorie, sans les thèmes
export const CUSTOM_ICONS = Object.assign({}, ...ICON_GROUPS.map(g => g.icons));

// Icônes proposées pour les comptes ajoutés (carte virtuelle, tirelire...)
export const ACCOUNT_ICONS = {
  card: "Carte", wallet: "Portefeuille", piggy: "Tirelire", bank: "Banque", mobile: "Téléphone",
  coins: "Pièces", briefcase: "Travail", gift: "Cadeau",
};

// Affiche l'icône d'une catégorie ou d'une source.
// Les anciennes catégories perso n'ont qu'un emoji : on l'affiche tel quel.
export function Icon({ item, name, size = 20 }) {
  const Component = ICONS[name || item?.icon];
  if (Component) return <Component size={size} stroke={1.8} />;
  if (item?.emoji) return <span style={{ fontSize: size * 0.9, lineHeight: 1 }}>{item.emoji}</span>;
  return <IconTag size={size} stroke={1.8} />;
}

// Choix d'une icône, rangée par thème
export function IconPicker({ value, onChange }) {
  return (
    <div className="icon-picker">
      {ICON_GROUPS.map(group => (
        <div key={group.title}>
          <div className="icon-picker-title">{group.title}</div>
          <div className="icon-picker-grid" role="radiogroup" aria-label={group.title}>
            {Object.entries(group.icons).map(([name, label]) => (
              <button
                key={name}
                type="button"
                role="radio"
                aria-checked={value === name}
                aria-label={label}
                title={label}
                className={`choice vertical ${value === name ? "selected" : ""}`}
                onClick={() => onChange(name)}
              >
                <span className="choice-icon"><Icon name={name} size={21} /></span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
