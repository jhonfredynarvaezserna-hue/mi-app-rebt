/* J.F Electricidad y Climatización — fotos ilustrativas en tarjetas.
   No altera los enlaces, la IA, cálculos, trabajos realizados ni imágenes propias. */
(function () {
    'use strict';

    const script = document.currentScript;
    const imagen = new URL('./jf-fotos.png', script ? script.src : location.href).href;
    const normalizar = texto => texto.normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '').toLowerCase();

    // Coordenadas [columna, fila] dentro de una cuadrícula de 4 x 3.
    const fotos = [
        [/vehiculo electrico|recarga|cargador/, 0, 0],
        [/solar|fotovoltaica/, 1, 0],
        [/knx|domotica inalambrica|iot/, 2, 0],
        [/climatizacion|aire acondicionado/, 3, 0],
        [/instalaciones interiores|cuadro electrico|protecciones/, 0, 1],
        [/automatismos|inversion de giro|motor|piscinas|riego/, 1, 1],
        [/caida tension|caida de tension|dimensionador|compensacion reactiva|simulador|laboratorio/, 2, 1],
        [/ict|telecomunicaciones/, 3, 1],
        [/apuntes|electrotecnia|rebt|rite|esquemas|alta en industria/, 0, 2],
        [/asesor de voz|asesor parlante/, 1, 2],
        [/facturas|facturacion|tarifas|presupuesto/, 2, 2],
        [/servicio tecnico/, 3, 2]
    ];

    function instalar() {
        if (!document.getElementById('jf-estilo-fotos')) {
            const css = document.createElement('style');
            css.id = 'jf-estilo-fotos';
            css.textContent = [
                '.jf-foto-modulo {display:block;width:100%;max-width:230px;aspect-ratio:1/1;',
                'margin:0 auto 14px;border-radius:12px;background-repeat:no-repeat;',
                'background-size:400% 300%;box-shadow:0 5px 16px rgba(0,0,0,.24);}',
                '@media(max-width:600px){.jf-foto-modulo{max-width:180px;}}',
                '@media(prefers-reduced-motion:no-preference){.jf-foto-modulo{transition:filter .2s;}',
                '.jf-foto-modulo:hover{filter:brightness(1.08);}}'
            ].join('');
            document.head.append(css);
        }

        document.querySelectorAll('#vista-inicio h3').forEach(titulo => {
            const datos = fotos.find(f => f[0].test(normalizar(titulo.textContent)));
            if (!datos || titulo.dataset.jfFoto) return;

            // Conserva cualquier fotografía o logotipo que ya estuviera en la tarjeta.
            const anterior = titulo.previousElementSibling;
            if (anterior && (anterior.matches('img,picture') ||
                anterior.querySelector('img,picture'))) return;

            const foto = document.createElement('div');
            foto.className = 'jf-foto-modulo';
            foto.setAttribute('aria-hidden', 'true');
            foto.style.backgroundImage = 'url("' + imagen + '")';
            foto.style.backgroundPosition = (datos[1] * 100 / 3) + '% ' +
                (datos[2] * 100 / 2) + '%';
            titulo.before(foto);

            // Oculta solo los iconos decorativos, no imágenes ni texto de la tarjeta.
            if (anterior && anterior.textContent.trim().length <= 8 &&
                (/[\p{Extended_Pictographic}]/u.test(anterior.textContent) ||
                anterior.querySelector('svg') || anterior.matches('svg'))) {
                anterior.hidden = true;
                anterior.style.display = 'none';
            }

            titulo.dataset.jfFoto = '1';
        });
    }

    // Si falta la imagen, deja los iconos existentes en vez de mostrar tarjetas vacías.
    const prueba = new Image();
    prueba.onload = function () {
        instalar();
        if (document.readyState !== 'complete') {
            window.addEventListener('load', instalar, {once:true});
        }
    };
    prueba.onerror = function () {
        console.warn('J.F: no se pudo cargar jf-fotos.png; se mantienen los iconos.');
    };
    prueba.src = imagen;
})();
