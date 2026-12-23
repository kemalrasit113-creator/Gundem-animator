// Döngü videosu seçenekleri (tarayıcı ve node ortak; three.js içermez)
export const PALET = {
  mor: { ad: 'Mor', bg: '#231a35', c: ['#b48cff', '#8f5bff', '#e0ccff', '#6a3fd1'] },
  turkuaz_amber: { ad: 'Turkuaz ve Amber', bg: '#0e2629', c: ['#2ec4b6', '#ffb347', '#cbf3f0', '#ff8c1a'] },
  pembe_lime: { ad: 'Pembe ve Fıstık Yeşili', bg: '#1c2414', c: ['#ff8fc7', '#b8f35a', '#ffd1e8', '#7fcf2a'] },
  altin_siyah: { ad: 'Altın ve Siyah', bg: '#0d0d0f', c: ['#e2b84b', '#2b2b30', '#f6dc95', '#8a6a24'] },
  gok: { ad: 'Gök Mavisi', bg: '#0c1a2b', c: ['#7cc6fe', '#4f8ef7', '#d6eeff', '#2a5bd7'] },
  pastel: { ad: 'Pastel', bg: '#efe6da', c: ['#ffadad', '#ffd6a5', '#caffbf', '#9bd8ff'] },
  teal_mor: { ad: 'Turkuaz ve Mor', bg: '#14102a', c: ['#2dd4bf', '#8b5cf6', '#a7f3e4', '#c4b5fd'] },
  mercan: { ad: 'Mercan', bg: '#2a1416', c: ['#ff6b6b', '#ffd166', '#ffe5d9', '#ef476f'] },
};
export const SEKIL = ['kup', 'karo', 'kule', 'halka', 'altigen'];
export const YON = ['kose', 'merkez', 'kenar'];
export const SEKIL_AD = { kup: 'Küp Katmanları', karo: 'Karolar', kule: 'Sütunlar', halka: 'Halkalar', altigen: 'Altıgen Katmanlar' };
export const HAREKET = { kup: { kose: 'Köşeden Köşeye Dönüyor', merkez: 'Merkezden Dışa Dönüyor', kenar: 'Kenardan Kenara Dönüyor' },
  karo: { kose: 'Köşeden Köşeye Ters Dönüyor', merkez: 'Merkezden Dalga Gibi Ters Dönüyor', kenar: 'Bir Uçtan Öbürüne Ters Dönüyor' },
  kule: { kose: 'Köşeden Dalga Gibi Yükselip Alçalıyor', merkez: 'Merkezden Halka Halka Yükseliyor', kenar: 'Deniz Dalgası Gibi Yükselip Alçalıyor' },
  halka: { kose: 'Sırayla Takla Atıyor', merkez: 'İçten Dışa Takla Atıyor', kenar: 'Tek Tek Ters Dönüyor' },
  altigen: { kose: 'Sonsuz Döngüde Dönüyor', merkez: 'Merkezden Dışa Dönüyor', kenar: 'Dalga Gibi Dönüyor' } };
export const EMOJI = { kup: '🧊', karo: '🟪', kule: '🌊', halka: '⭕', altigen: '🔷' };
