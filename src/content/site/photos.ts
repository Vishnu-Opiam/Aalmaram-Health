/**
 * Free-licence place photography (Unsplash licence), until we have our own.
 * Brief §3 "Ethical line": no hospital, needle, blood or scrubs imagery, so the
 * clinic photographs of the pre-pivot site are gone.
 *
 * `w` and `h` are the original's pixel size: a box narrower than the
 * photograph's shape crops its sides, so the image fetched must be wider than
 * the box (SiteImage works this out). `focus` is the CSS object-position that
 * keeps the subject in narrow crops.
 */
export type Photo = { src: string; alt: string; credit: string; href: string; w: number; h: number; focus?: string };

const unsplash = (id: string, alt: string, credit: string, page: string, [w, h]: [number, number], focus?: string): Photo => ({
  src: `https://images.unsplash.com/photo-${id}`,
  alt,
  credit,
  href: `https://unsplash.com/photos/${page}`,
  w,
  h,
  focus,
});

export const PHOTOS = {
  lake: unsplash("1583482011546-c327a8076798", "A boatman poles a canoe across a still lake at dawn, with palm islands behind", "Marieke Weller", "vwMBUwR72UM", [5328, 4000]),
  prow: unsplash("1583482939907-d6959d54af75", "The prow of a wooden canoe on still water at first light", "Marieke Weller", "lHHnoBDqSK8", [5328, 4000]),
  river: unsplash("1643614331150-37823121afce", "A boat moored on a misty river lined with palms and fishing nets", "Emmanual Thomas", "Re6R7pDEo5c", [2268, 4032]),
  nets: unsplash("1583558257444-cfba032b49ea", "A Chinese fishing net against the evening sky in Kochi", "Sarfaraz Siddiqui", "6MMW6cMIgX0", [4288, 2848]),
  dhara: unsplash("1775133263714-848c8fe09e73", "Warm oil poured in a thin stream onto the forehead during an Ayurveda treatment", "Charanjeet Dhiman", "kvf5kfVMqng", [5472, 3648], "20% 80%"),
  treatmentRoom: unsplash("1731597076108-f3bbe268162f", "A treatment room with a brass oil vessel hanging above a wooden table", "Gokul Gurung", "N3Ll8c2uLgE", [5868, 3301]),
  mortar: unsplash("1492552085122-36706c238263", "Herbs ground by hand in a stone mortar", "Katherine Hanlon", "bd_fCZhy_W8", [5100, 3300]),
  tea: unsplash("1491497895121-1334fc14d8c9", "Misty tea gardens on the hills of Munnar", "Vivek Kumar", "JS_ohjocm00", [4824, 3216]),
  hills: unsplash("1766671965039-8bc8687390ad", "Misty mountains above a calm lake at sunrise", "Anjith Paul", "biC4hql1lWU", [6048, 4024]),
  kathakali: unsplash("1597735881932-d9664c9bbcea", "A Kathakali performer in green face paint and an ornate headdress", "Divyanshi Verma", "h3SyJYsqYSo", [2497, 3786], "65% 50%"),
  kathakaliStage: unsplash("1691075213372-ff9e2d6d7645", "A Kathakali performer on stage, with drummers behind", "Anantha Krishnan", "zMfvtg7jfuc", [6720, 4480]),
  palms: unsplash("1679934409073-838c884261fb", "Coconut palms in morning fog", "Hardik Monga", "GfFsbhNOW5c", [6000, 4000]),
  canal: unsplash("1704365159871-6bf63f00b9c8", "A canoe on a narrow canal through palm groves, seen from above", "Swastik Arora", "h-PHS1XHC0I", [4000, 2250]),
  coast: unsplash("1697193374263-8aeb5488dabe", "Cliffs above the sea on Kerala's southern coast", "Faraz Ghori", "Un0s8OmOEr0", [4496, 3000]),
  houseboat: unsplash("1593693411515-c20261bcad6e", "A houseboat on the palm-lined backwaters of Alappuzha", "Abhishek Prasad", "ii0oWs5abCo", [6016, 4016]),
  sadya: unsplash("1625398407796-82650a8c135f", "A sadya: rice, curries and pappadam served on a banana leaf", "Saktheeswaran Govindarajan", "yCIcDyKm440", [3000, 3000]),
  kochi: unsplash("1696966358360-f64c761e0cb5", "Old waterfront buildings across the water in Kochi", "Sleeba Thomas", "7FNVvI2Lezc", [5928, 2808]),
} satisfies Record<string, Photo>;
