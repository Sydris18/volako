// Icônes Tabler (https://tabler.io/icons) : un nom court -> une icône.
// Les données (catégories, sources) ne stockent que le nom, ce qui reste léger dans Firestore.
import {
  IconBuildingBank, IconCash, IconDeviceMobile, IconDeviceMobileMessage,
  IconToolsKitchen2, IconBus, IconHome, IconFirstAidKit, IconMovie, IconShoppingBag, IconReceipt, IconCoin, IconDots,
  IconUsers, IconBuildingChurch, IconBolt, IconDroplet, IconPhone, IconWifi, IconSchool, IconBabyCarriage,
  IconGift, IconHeart, IconCoffee, IconShirt, IconCar, IconTool, IconBarbell, IconPaw, IconPlane, IconTag,
  IconCreditCard, IconWallet, IconPigMoney, IconBriefcase, IconCoins,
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
};

// Icônes proposées pour les catégories personnalisées (nom -> libellé lu par les lecteurs d'écran)
export const CUSTOM_ICONS = {
  family: "Famille", church: "Église", electricity: "Électricité", water: "Eau", phone: "Téléphone",
  internet: "Internet", school: "École", baby: "Bébé", gift: "Cadeau", heart: "Cœur", coffee: "Café",
  clothes: "Vêtements", car: "Voiture", repair: "Réparation", sport: "Sport", pet: "Animal",
  travel: "Voyage", tag: "Autre",
};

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
