const FEMALE = ['Aria', 'Elowen', 'Lyra', 'Seraphine', 'Mirelle', 'Thalia', 'Isolde', 'Vanya', 'Kaelia', 'Nerys', 'Selene', 'Brynja', 'Alessia', 'Ilaria', 'Morgana', 'Freya', 'Ysolda', 'Tamsin', 'Oriel', 'Zephyra'];
const MALE = ['Aldric', 'Bryn', 'Caelan', 'Darian', 'Eamon', 'Fenris', 'Gareth', 'Hadrian', 'Ivor', 'Kaelen', 'Lucan', 'Marcus', 'Orin', 'Peregrin', 'Rurik', 'Soren', 'Thorin', 'Ulric', 'Varian', 'Zephyr'];
const SURNAMES = ['Lunargento', 'Pietrafiera', 'Ombravento', 'Cuoredrago', 'Fiammanera', 'Boscoalto', 'Ferroscuro', 'Albalucente', 'Rovosecco', 'Tempestaverde', 'Spadaverde', 'Valleombrosa', 'Stellacadente', 'Martellodoro', 'Nebbiarossa', 'Corvonero'];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Random fantasy name; `gender` is 'f' or 'm'. */
export function randomCharacterName(gender = 'f') {
  return `${pick(gender === 'm' ? MALE : FEMALE)} ${pick(SURNAMES)}`;
}
