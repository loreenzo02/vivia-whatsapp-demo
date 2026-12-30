import { db } from "../lib/db";

// Todos los datos son ficticios: propietarios, direcciones y precios.
const QUESTIONS = JSON.stringify(["occupants", "contractType", "monthlyIncome", "pets"]);

const PROPERTIES = [
  {
    code: "MADRIDCHAMBERI01",
    title: "Piso en Chamberí",
    address: "Calle Ejemplo 1",
    neighborhood: "Chamberí, Madrid",
    rentPrice: 1200,
    bedrooms: 2,
    sqm: 65,
    description: "Piso luminoso y reformado, con cocina equipada y ascensor en el edificio.",
    ownerRequirements: "Contrato indefinido, sin mascotas y máximo 2 personas.",
    lat: 40.4378,
    lng: -3.7028,
  },
  {
    code: "MADRIDRETIRO02",
    title: "Piso familiar junto al Retiro",
    address: "Calle Ejemplo 2",
    neighborhood: "Retiro, Madrid",
    rentPrice: 1500,
    bedrooms: 3,
    sqm: 85,
    description: "Piso reformado a pocos minutos del parque, ideal para familias.",
    ownerRequirements: "Prioridad a familias, contrato indefinido y sin mascotas grandes.",
    lat: 40.4153,
    lng: -3.6824,
  },
  {
    code: "MADRIDLATINA03",
    title: "Piso económico en La Latina",
    address: "Calle Ejemplo 3",
    neighborhood: "La Latina, Madrid",
    rentPrice: 950,
    bedrooms: 2,
    sqm: 60,
    description: "Piso con encanto en el casco histórico.",
    ownerRequirements: "Inquilinos responsables, se aceptan mascotas pequeñas.",
    lat: 40.4098,
    lng: -3.7124,
  },
  {
    code: "BCNEIXAMPLE04",
    title: "Piso con balcón en el Eixample",
    address: "Carrer Exemple 4",
    neighborhood: "Eixample, Barcelona",
    rentPrice: 1600,
    bedrooms: 3,
    sqm: 90,
    description: "Piso con balcón a la calle y suelos de mosaico originales.",
    ownerRequirements: "Parejas o familias con ingresos estables. Se aceptan mascotas pequeñas.",
    lat: 41.3888,
    lng: 2.159,
  },
  {
    code: "VLCRUZAFA05",
    title: "Estudio en Ruzafa",
    address: "Calle Ejemplo 5",
    neighborhood: "Ruzafa, Valencia",
    rentPrice: 750,
    bedrooms: 1,
    sqm: 40,
    description: "Estudio moderno recién renovado, ideal para una persona.",
    ownerRequirements: "Un único inquilino con nómina o autónomo. Sin mascotas.",
    lat: 39.4589,
    lng: -0.3712,
  },
];

async function main() {
  const owner = await db.owner.upsert({
    where: { email: "propietaria@example.com" },
    update: {},
    create: { name: "Propietaria Demo", email: "propietaria@example.com" },
  });

  for (const property of PROPERTIES) {
    const data = { ...property, ownerId: owner.id, questionsJson: QUESTIONS };
    await db.property.upsert({ where: { code: property.code }, update: data, create: data });
  }
  console.log(`${PROPERTIES.length} viviendas de ejemplo listas.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
