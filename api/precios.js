const proveedores=['OBRAMAT','Saltoki','Sonepar','Electro Stocks','Leroy Merlin','ManoMano','Brico Depôt','Almacenes eléctricos Alicante'];
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Método no permitido'});}
  let body=req.body;if(typeof body==='string'){try{body=JSON.parse(body);}catch{return res.status(400).json({error:'Solicitud incorrecta.'});}}
  const producto=typeof body?.producto==='string'?body.producto.trim():'';
  if(!producto||producto.length>300)return res.status(400).json({error:'Introduce un material válido.'});
  const fuentes=proveedores.map(proveedor=>({titulo:'Buscar en '+proveedor,enlace:'https://www.google.com/search?q='+encodeURIComponent(proveedor+' '+producto+' Alicante España precio')}));
  return res.status(200).json({modo:'manual',text:'Enlaces de búsqueda gratuitos. Comprueba referencia exacta, unidad, IVA, disponibilidad y envío. Introduce únicamente tarifas confirmadas en el catálogo para presupuestar.',fuentes,fecha:new Date().toISOString(),verificado:false});
}
