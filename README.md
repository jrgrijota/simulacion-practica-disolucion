# Preparar una disolución — Práctica de laboratorio

Práctica de laboratorio simulada para **Física y Química de ESO y 1.º de Bachillerato**: se prepara
una disolución de sulfato de cobre(II) de concentración conocida pesando el soluto, disolviéndolo en
un vaso, pasándolo a un **matraz aforado**, enrasando gota a gota y homogeneizando. Forma parte de la
gama **Prácticas de laboratorio** de [simulaciencia.es](https://simulaciencia.es).

## Niveles y curso

- **Guiada:** ocho pasos con su porqué y un cuaderno que revisa cada dato (valor, cifras y unidad).
  Usa los encargos de práctica **A, B y C**. Al final, el técnico mide la disolución y dice cuánto
  soluto llegó al matraz, cómo quedó el enrase y si es homogénea.
- **Libre:** solo el material y el número de encargo, sin corrección, para trabajar con el guion en
  papel. Usa los **30 encargos numerados** (uno por alumno), que cambian el volumen (50, 100 o 250 mL)
  y la concentración. El botón «Entregar al técnico» da la concentración que de verdad tiene la
  disolución. La clave va en la guía docente (`js/encargos.js`).
- **ESO:** concentración en g/L (gramos de cristales por litro).
- **Bachillerato:** mol/L con la masa molar de la sal hidratada (249,69 g/mol) e incertidumbre de c.

Enlace directo: `?nivel=guiada|libre&curso=eso|bach&encargo=A|B|C|1…30`.

## Cómo se maneja

- El material se coge y se lleva con el puntero, como en el laboratorio. El frasco de reactivo se abre
  tocándolo. La **espátula** coge más cuanto más se hunde; sobre el vidrio de reloj se vuelca al bajarla
  y suelta cristal a cristal si se mueve a un lado y a otro. El **vidrio de reloj** se lleva al plato y
  después al vaso. El **frasco lavador** echa agua al acercar su punta al vaso, al vidrio de reloj o a
  la boca del matraz. La **varilla** remueve al moverla. El **vaso** se vierte llevándolo a la boca del
  matraz. El **embudo** espera en la repisa y el **tapón** y el **cuentagotas**, en la mesa: el
  cuentagotas se deja sobre la boca del matraz y suelta una gota cada vez que se toca. Con el tapón
  puesto, el matraz se voltea arrastrándolo hacia un lado.
- Las teclas **ON** y **TARA** de la balanza se pulsan en el dibujo. Los botones solo aparecen al
  recorrer la página con el teclado (y en el móvil, donde el banco se ve por partes).
- El **ojo** se arrastra (o se mueve con las flechas). La vista ampliada ×5 enseña el aforo como se ve
  desde esa altura: una sola línea si el ojo está a su altura y un óvalo si no lo está.
- Los errores no se bloquean: se pueden cometer y dejan huella (cristales en el vidrio de reloj, gotas
  azules en el vaso, charco si se vierte sin embudo, color en capas si no se invierte).

## Modelo

- Escala única de 2 px/mm, vista frontal. Matraces de clase A con sus medidas reales; el nivel sale de
  integrar el volumen del bulbo y del cuello. Una gota son 0,05 mL.
- Sin ruido oculto: la concentración final es la masa de soluto que llegó al matraz entre el volumen
  que hay en él. Al volcar queda entre el 2 % y el 4 % del soluto pegado al vidrio de reloj; al verter,
  1,2 mL de líquido mojan el vaso, y cada enjuague arrastra la mayor parte.
- Símbolos: división con «/» y multiplicación con «·».

## Licencia

Código bajo licencia MIT (`LICENSE`). Contenidos didácticos según `LICENSE-CONTENT.md`.

## Segunda parte: «Diluir una disolución» (`dilucion/`)

En la carpeta `dilucion/` hay una segunda práctica, con el mismo banco y el mismo estilo: a partir de
una **disolución madre** de sulfato de cobre(II) se prepara otra más diluida con **pipeta aforada** y
matraz aforado. La idea que se trabaja es que **el soluto se conserva**: lo que sale de la pipeta es
todo el soluto que tendrá la disolución, y el agua solo lo reparte en más volumen (c₁ · V₁ = c₂ · V₂).

- **Material:** frasco de la madre, vaso, tres pipetas aforadas (5, 10 y 25 mL) en su soporte,
  aspirador de rueda, matraz aforado (50, 100 o 250 mL), frasco lavador, cuentagotas y tapón.
- **Cómo se maneja:** el frasco se abre tocándolo y se lleva al vaso para verter; la pipeta se lleva
  del soporte al vaso; la **rueda del aspirador** se arrastra hacia arriba para aspirar y hacia abajo
  para enrasar en la marca (vista ampliada 5x); en la boca del matraz la pipeta se toca y se vacía
  sola. El resto (agua, enrase gota a gota, tapón e inversiones) es igual que en la primera parte.
  Todo tiene además su botón, para teclado y pantallas pequeñas.
- **«Ver el soluto»:** dibuja el soluto como puntos que se pueden contar en el vaso, en la pipeta y
  en el matraz, antes y después de añadir el agua.
- **Guiada:** ocho pasos, encargos A, B y C. El cálculo se pide en dos pasos con sentido (soluto que
  necesita la disolución y volumen de madre que lo contiene). **Libre:** 30 encargos numerados y
  «Entregar al técnico». **ESO** en g/L; **Bachillerato** en mol/L, con factor de dilución e
  incertidumbre.
- **Errores que se pueden cometer:** pipeta equivocada, poca madre en el vaso (entra aire), no
  enrasar la pipeta, soplar la última gota, echar agua en el vaso de la madre, pasarse del aforo,
  pasar dos pipetas y no invertir. En Guiada el técnico los explica; en Libre se notan en la medida.
- Las pipetas se dibujan con su diámetro y su bulbo reales, pero con los tubos acortados para que
  quepan en el banco.

Enlace directo: `dilucion/?nivel=guiada|libre&curso=eso|bach&encargo=A|B|C|1…30`. La clave de los
encargos está en `dilucion/js/encargos.js`.

Idiomas: español y, con `?lang=`, inglés, catalán, valenciano, euskera, gallego y portugués de Brasil.
Las frases propias de esta parte están en `dilucion/js/i18n-*.js`; las que comparte con la primera
se toman de `js/i18n-*.js` (en portugués van todas en `dilucion/js/i18n-pt.js`).
