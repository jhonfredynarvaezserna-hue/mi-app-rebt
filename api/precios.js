
const proveedores = [
  "OBRAMAT",
  "Saltoki",
  "Sonepar",
  "Electro Stocks",
  "Leroy Merlin",
  "ManoMano",
  "Brico Depôt",
  "Almacenes eléctricos Alicante"
];

export default async function handler(req, res) {

  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Método no permitido"
    });
  }

  const producto = req.body?.producto;

  if (
    typeof producto !== "string" ||
    !producto.trim() ||
    producto.length > 300
  ) {
    return res.status(400).json({
      error: "Introduce un material válido."
    });
  }

  const fuentes = proveedores.map(proveedor => ({
    titulo: "Buscar en " + proveedor,
    enlace:
      "https://www.google.com/search?q=" +
      encodeURIComponent(
        proveedor + " " + producto + " Alicante España precio"
      )
  }));

  return res.status(200).json({
    modo: "manual",
    text: "Consulta los precios en los enlaces de cada proveedor. Después incorpóralos al presupuesto.",
    fuentes,
    fecha: new Date().toISOString(),
    verificado: false
  });

}
