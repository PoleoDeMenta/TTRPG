// Generado automáticamente por ACTUALIZAR_DATOS.bat. No editar a mano.
window.DB = window.DB || {};
DB.config = {
  "cantidad": {
    "1": "max",
    "2": 2,
    "3": 1,
    "4": 1
  },
  "rangosEtapa": {
    "1": {
      "1": "1-7",
      "2": "8-10"
    },
    "2": {
      "1": "1-4",
      "2": "5-8",
      "3": "9-10"
    },
    "3": {
      "1": "1-3",
      "2": "4-6",
      "3": "7-9",
      "4": "10"
    },
    "4": {
      "2": "1-2",
      "3": "3-6",
      "4": "7-10"
    }
  }
};

DB.terrenos = [
  {
    "id": "camino",
    "nombre": "Camino",
    "encuentro": 4,
    "familias": [
      [
        "Lobo",
        "1-5"
      ],
      [
        "Goblin",
        "6-10"
      ]
    ]
  },
  {
    "id": "llanura",
    "nombre": "Llanura",
    "encuentro": 5,
    "familias": [
      [
        "Lobo",
        "1-4"
      ],
      [
        "Limo",
        "5-7"
      ],
      [
        "Goblin",
        "8-10"
      ]
    ]
  },
  {
    "id": "bosque",
    "nombre": "Bosque",
    "encuentro": 5,
    "familias": [
      [
        "Lobo",
        "1-3"
      ],
      [
        "Goblin",
        "4-6"
      ],
      [
        "Murciélago",
        "7-9"
      ],
      [
        "Limo",
        "10"
      ]
    ]
  },
  {
    "id": "lago",
    "nombre": "Lago",
    "encuentro": 5,
    "familias": [
      [
        "Limo",
        "1-3"
      ],
      [
        "Sapo",
        "4-7"
      ],
      [
        "Sirena",
        "8-10"
      ]
    ]
  },
  {
    "id": "montana",
    "nombre": "Montaña",
    "encuentro": 7,
    "familias": [
      [
        "Murciélago",
        "1-4"
      ],
      [
        "Lobo",
        "5-7"
      ],
      [
        "Goblin",
        "8-10"
      ]
    ]
  },
  {
    "id": "ciudad",
    "nombre": "Ciudad",
    "encuentro": 0,
    "familias": []
  },
  {
    "id": "aldea",
    "nombre": "Aldea",
    "encuentro": 0,
    "familias": []
  }
];

DB.misiones = [
  {
    "id": "A",
    "nombre": "El bosque que se apaga",
    "tipo": "principal",
    "disponibleEn": "",
    "tipoSecundaria": "",
    "idEncuentro": "",
    "objeto": "",
    "descripcion": "Las luces de las hadas se apagan en el bosque de Alba. Aldair, su árbol guardián, está siendo consumido por un poder oscuro que corrompe todo lo que tocan sus raíces.",
    "objetivo": "Salvad el bosque de Alba poniendo fin al poder oscuro que consume a Aldair.",
    "limite": 28,
    "etapas": [
      [
        1,
        10
      ],
      [
        11,
        19
      ],
      [
        20,
        28
      ]
    ],
    "alInteractuar": "",
    "desbloquea": "",
    "introduccion": "Desde que existe memoria, el bosque de Alba ha brillado de noche. Miles de hadas danzaban entre las ramas, alimentadas por la savia de Aldair, el Árbol Guardián, cuyas raíces abrazan cada arroyo y cada piedra.\n\nHace tres noches, una de las luces se apagó. Luego fueron cientos. Las hojas se vuelven negras, los animales huyen y las aguas que antes curaban ahora amargan. Los pocos que se han acercado al corazón del bosque hablan de un susurro entre las ramas… y de un guardián que ya no reconoce a los suyos.\n\nAlgo oscuro se ha enroscado en las raíces de Aldair. Si el árbol cae, las hadas caerán con él, y la podredumbre llegará a las puertas de la ciudad.\n\nVosotros habéis respondido a la llamada. Preparaos bien: el bosque no perdona las prisas, pero tampoco esperará para siempre.",
    "objetosIniciales": "Armas: Espada de madera, Bastón de aprendiz, Daga de cobre, Nudilleras de bronce.\nArmaduras: Ropa de viajero, Armadura básica, Ropajes de peleador, Túnica de aprendiz.\nAccesorios y otros: Brazalete de guerrero, Collar de canalización, Visor certero, Gema de fuego, Gema de hielo, Gema de rayo.",
    "encuentroFinal": "AE02",
    "textoFinal": "La corteza negra se resquebraja y de ella cae una astilla de cristal oscuro, que se deshace al tocar la luz. Aldair despierta. Una a una, las hadas vuelven a brillar y Alba recupera su amanecer. Pero aquel cristal no nació en el bosque… venía de la montaña.",
    "combate": "",
    "lugar": "",
    "nodos": [
      {
        "id": "AN01",
        "nodo": 1,
        "nombre": "Ciudad de las hadas",
        "descripcion": "Los faroles arden en pleno día. Desde que las hadas callan, nadie en la ciudad se fía de las sombras.",
        "objetivo": "Averiguad qué se sabe de la corrupción.",
        "alInteractuar": "El viejo farolero Teodor os detiene: «Sin la luz de las hadas vais a ciegas. En el santuario del bosque queda una gema que guarda fuego, hielo y rayo. Si alguien la merece, sois vosotros».",
        "desbloquea": [
          "A03"
        ],
        "combate": ""
      },
      {
        "id": "AN06",
        "nodo": 2,
        "nombre": "Camino de Alba",
        "descripcion": "El camino que une la ciudad con el bosque. Las flores de los márgenes se han vuelto grises.",
        "objetivo": "",
        "alInteractuar": "",
        "desbloquea": [],
        "combate": ""
      },
      {
        "id": "AN07",
        "nodo": 3,
        "nombre": "Linde del bosque",
        "descripcion": "Aquí empiezan los árboles antiguos. No se oye un solo pájaro.",
        "objetivo": "",
        "alInteractuar": "",
        "desbloquea": [],
        "combate": ""
      },
      {
        "id": "AN04",
        "nodo": 4,
        "nombre": "Corazón del bosque",
        "descripcion": "El aire huele a podredumbre. En el centro del claro se alza Aldair, retorcido y sin una sola luz.",
        "objetivo": "Poned fin al poder oscuro.",
        "alInteractuar": "Las raíces se cierran a vuestra espalda. La corteza de Aldair se abre como un párpado y una voz que no es la suya susurra: «La luz se acabó». Una vez dentro no habrá vuelta atrás.",
        "desbloquea": [],
        "combate": "AE02"
      },
      {
        "id": "AN03",
        "nodo": 5,
        "nombre": "Aldea Karik",
        "descripcion": "Una pequeña aldea de leñadores al pie de la montaña. Las puertas se cierran antes de que anochezca.",
        "objetivo": "Descansad y preguntad a los aldeanos.",
        "alInteractuar": "En la posada de la aldea os encontrais con varios habitantes. La anciana Marga habla primero: «Nessa nunca hizo daño a nadie… hasta que el agua se volvió negra. Con el rayo quizá podáis aturdirla». Bron, un leñador con los brazos vendados, añade: «El guardián bebe de la tierra y se burla de las tormentas. Pero su madera está seca: temerá al fuego. En mi vieja forja queda una brasa que os servirá».",
        "desbloquea": [
          "A01",
          "A02"
        ],
        "combate": ""
      },
      {
        "id": "AN08",
        "nodo": 6,
        "nombre": "Cruce del Espejo",
        "descripcion": "Un mojón gastado señala el lago a un lado y Juncal al otro.",
        "objetivo": "",
        "alInteractuar": "",
        "desbloquea": [],
        "combate": ""
      },
      {
        "id": "AN02",
        "nodo": 7,
        "nombre": "Lago Hessa",
        "descripcion": "El agua está negra e inmóvil. Algo enorme dibuja círculos bajo la superficie.",
        "objetivo": "Descubrid qué le ha ocurrido a la guardiana del lago.",
        "alInteractuar": "",
        "desbloquea": [],
        "combate": ""
      },
      {
        "id": "AN05",
        "nodo": 8,
        "nombre": "Juncal",
        "descripcion": "Casas sobre pilotes entre los juncos. Los pescadores llevan días sin echar las redes.",
        "objetivo": "Reponed fuerzas y provisiones.",
        "alInteractuar": "La mercader Nela abre su puesto: «Quedan pociones y antídotos. Si vais al lago, no vayáis sin ellos».",
        "desbloquea": [],
        "combate": ""
      },
      {
        "id": "AN09",
        "nodo": 9,
        "nombre": "Santuario de las luciérnagas",
        "descripcion": "Un altar cubierto de musgo donde aún resisten unas pocas luces temblorosas.",
        "objetivo": "",
        "alInteractuar": "",
        "desbloquea": [],
        "combate": ""
      },
      {
        "id": "AN10",
        "nodo": 10,
        "nombre": "Forja vieja",
        "descripcion": "Una forja abandonada. Entre las cenizas, algo sigue dando calor.",
        "objetivo": "",
        "alInteractuar": "",
        "desbloquea": [],
        "combate": ""
      },
      {
        "id": "AN11",
        "nodo": 11,
        "nombre": "Llanura de Brezo",
        "descripcion": "Brezo alto y viento. Desde aquí se ve cómo la mancha negra avanza sobre el bosque.",
        "objetivo": "",
        "alInteractuar": "",
        "desbloquea": [],
        "combate": ""
      },
      {
        "id": "AN12",
        "nodo": 12,
        "nombre": "Claro marchito",
        "descripcion": "Tocones negros donde antes había un anillo de hadas. El susurro se oye cada vez más cerca.",
        "objetivo": "",
        "alInteractuar": "",
        "desbloquea": [],
        "combate": ""
      }
    ],
    "fijos": [
      {
        "id": "AE01",
        "nombre": "Semijefe: Nessa, serpiente del Lago Hessa (nodo 7)",
        "nota": "Jefe misión secundaria a1",
        "enemigos": [
          {
            "familia": "Serpiente Hessa",
            "rango": 1,
            "n": 1,
            "rangosDesde": [
              6,
              11,
              16
            ]
          }
        ]
      },
      {
        "id": "AE02",
        "nombre": "Ancestro marchito",
        "nota": "Jefe misión A",
        "enemigos": [
          {
            "familia": "Árbol marchito",
            "rango": 1,
            "n": 1,
            "rangosDesde": [
              8,
              15,
              21
            ]
          },
          {
            "familia": "Tocón maldito",
            "rango": 1,
            "n": 2,
            "rangosDesde": [
              10,
              17,
              23
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "A01",
    "nombre": "El misterio del lago Hessa",
    "tipo": "secundaria",
    "disponibleEn": "A",
    "tipoSecundaria": "combate",
    "idEncuentro": "AE01",
    "objeto": "Anillo del pescador",
    "descripcion": "Nessa, la serpiente que protege el lago Hessa, bebe de aguas que las raíces de Aldair han envenenado. La que antes guiaba a los pescadores ahora hunde sus barcas.",
    "objetivo": "Enfrentaos a Nessa y liberadla de la corrupción.",
    "limite": 18,
    "etapas": [],
    "alInteractuar": "",
    "desbloquea": "",
    "introduccion": "",
    "objetosIniciales": "",
    "encuentroFinal": "",
    "textoFinal": "",
    "combate": "",
    "lugar": "AN02",
    "xp": 5,
    "nodos": [],
    "fijos": []
  },
  {
    "id": "A02",
    "nombre": "La brasa del leñador",
    "tipo": "secundaria",
    "disponibleEn": "A",
    "tipoSecundaria": "objeto",
    "idEncuentro": "",
    "objeto": "Brasa ancestral",
    "descripcion": "Bron, leñador de Karik, guardaba en la vieja forja una brasa que nunca se apaga. Dice que la madera corrompida teme su poder.",
    "objetivo": "Recuperad la Brasa ancestral en la Forja vieja.",
    "etapas": [],
    "alInteractuar": "",
    "desbloquea": "",
    "introduccion": "",
    "objetosIniciales": "",
    "encuentroFinal": "",
    "textoFinal": "",
    "combate": "",
    "lugar": "AN10",
    "xp": 4,
    "nodos": [],
    "fijos": []
  },
  {
    "id": "A03",
    "nombre": "El objeto escondido",
    "tipo": "secundaria",
    "disponibleEn": "A",
    "tipoSecundaria": "objeto",
    "idEncuentro": "",
    "objeto": "Gema arcana",
    "descripcion": "El farolero de la ciudad asegura que en el Santuario de las luciérnagas duerme una gema que responde al fuego, al hielo y al rayo.",
    "objetivo": "Recuperad la Gema arcana en el Santuario de las luciérnagas.",
    "etapas": [],
    "alInteractuar": "",
    "desbloquea": "",
    "introduccion": "",
    "objetosIniciales": "",
    "encuentroFinal": "",
    "textoFinal": "",
    "combate": "",
    "lugar": "AN09",
    "xp": 4,
    "nodos": [],
    "fijos": []
  },
  {
    "id": "B",
    "nombre": "La montaña maldita",
    "tipo": "principal",
    "disponibleEn": "",
    "tipoSecundaria": "",
    "idEncuentro": "",
    "objeto": "",
    "descripcion": "La montaña maldita lleva tiempo desprendiendo un aura oscura. Pocos son los que se atreven a subir a ella. Necesitamos un grupo de héroes que sepan enfrentarse al misterio que alberga.",
    "objetivo": "Avanza hasta la cueva de la montaña maldita y descubre su secreto.",
    "limite": 40,
    "etapas": [
      [
        1,
        10
      ],
      [
        11,
        20
      ],
      [
        21,
        30
      ],
      [
        31,
        40
      ]
    ],
    "alInteractuar": "",
    "desbloquea": "",
    "introduccion": "",
    "objetosIniciales": "",
    "encuentroFinal": "BE01",
    "textoFinal": "El Gólem se deshace en mil fragmentos y el aura de la montaña se apaga.",
    "combate": "",
    "lugar": "",
    "nodos": [
      {
        "id": "BN01",
        "nodo": 10,
        "nombre": "Cantera",
        "descripcion": "",
        "objetivo": "",
        "alInteractuar": "En la cantera en lo alto de la montaña os encontráis con un joven aventurero. Os advierte que la mina abandonada está acumulando una enorme cantidad de calor y cree saber el por qué. Aun así os advierte del peligro de entrar en ella.",
        "desbloquea": [
          "B02"
        ],
        "combate": ""
      },
      {
        "id": "BN11",
        "nodo": 11,
        "nombre": "La cueva",
        "descripcion": "La cueva brilla con un resplandor de cristal. Algo enorme se mueve en el fondo.",
        "objetivo": "",
        "alInteractuar": "",
        "desbloquea": [],
        "combate": "BE01"
      }
    ],
    "fijos": [
      {
        "id": "BE01",
        "nombre": "Jefe: Gólem de cristal",
        "nota": "Jefe misión B",
        "enemigos": [
          {
            "familia": "Gólem de cristal",
            "rango": 1,
            "n": 1,
            "rangosDesde": [
              11,
              21,
              31
            ]
          }
        ]
      },
      {
        "id": "BE02",
        "nombre": "Fénix",
        "nota": "Jefe misión secundaria b1",
        "enemigos": [
          {
            "familia": "Fénix ancestral",
            "rango": 1,
            "n": 1,
            "rangosDesde": [
              4,
              8,
              12
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "B01",
    "nombre": "El lago espejo",
    "tipo": "secundaria",
    "disponibleEn": "B",
    "tipoSecundaria": "objeto",
    "idEncuentro": "BE01",
    "objeto": "Gema arcana",
    "descripcion": "En la ladera sur de la montaña maldita hay un gran lago conocido como el Lago Espejo. Hay rumores que dicen que alberga grandes tesoros… Pero es peligroso adentrarse en él.",
    "objetivo": "Investiga la mina abandonada.",
    "etapas": [],
    "alInteractuar": "",
    "desbloquea": "",
    "introduccion": "",
    "objetosIniciales": "",
    "encuentroFinal": "",
    "textoFinal": "",
    "combate": "",
    "lugar": "",
    "nodos": [],
    "fijos": []
  },
  {
    "id": "B02",
    "nombre": "Las llamas eternas",
    "tipo": "secundaria",
    "disponibleEn": "B",
    "tipoSecundaria": "combate",
    "idEncuentro": "BE02",
    "objeto": "",
    "descripcion": "El fénix de la montaña maldita ha despertado. Solo los verdaderos héroes son capaces de enfrentarse a sus llamas y derrotarlo.",
    "objetivo": "Derrota al fénix de la montaña abandonada.",
    "etapas": [],
    "alInteractuar": "",
    "desbloquea": "",
    "introduccion": "",
    "objetosIniciales": "",
    "encuentroFinal": "",
    "textoFinal": "",
    "combate": "",
    "lugar": "",
    "nodos": [],
    "fijos": []
  },
  {
    "id": "C",
    "nombre": "El despertar del Dragón Eterno",
    "tipo": "principal",
    "disponibleEn": "",
    "tipoSecundaria": "",
    "idEncuentro": "",
    "objeto": "",
    "descripcion": "Durante siglos, las montañas del fin del mundo han permanecido selladas. Ahora, terremotos, tormentas de fuego y criaturas ancestrales anuncian el regreso de una entidad que se creía desaparecida: el Dragón Eterno.",
    "objetivo": "Detened el despertar del Dragón Eterno antes de que su fuego consuma el mundo.",
    "limite": 57,
    "etapas": [
      [
        1,
        15
      ],
      [
        16,
        29
      ],
      [
        30,
        43
      ],
      [
        44,
        57
      ]
    ],
    "alInteractuar": "",
    "desbloquea": "",
    "introduccion": "Las antiguas leyendas hablan de una criatura anterior a los reinos, los dioses y la propia memoria de los hombres. El Dragón Eterno no nació de ningún huevo ni fue creado por magia alguna. Según los textos más antiguos, siempre ha existido, dormido bajo las montañas del confín del mundo.\n\nDurante incontables generaciones, su sueño ha mantenido el equilibrio entre las fuerzas elementales. Pero algo ha cambiado. Los terremotos sacuden regiones enteras, los volcanes despiertan y el cielo se cubre de nubes ardientes. En las aldeas cercanas a las montañas han comenzado a aparecer criaturas que nadie había visto jamás.\n\nLos sabios han encontrado referencias a un antiguo sello que mantiene al dragón dormido. Sus fragmentos se encuentran dispersos por las tierras que rodean la montaña y alguien está reuniéndolos para romper la prisión.\n\nSi el Dragón Eterno despierta por completo, ningún ejército podrá detenerlo. Deberéis descubrir quién está detrás de su despertar, recuperar los secretos del antiguo sello y alcanzar el corazón de la montaña antes de que sea demasiado tarde.",
    "objetosIniciales": "Armas: Espada de madera, Bastón de aprendiz, Daga de cobre, Nudilleras de bronce.\nArmaduras: Ropa de viajero, Armadura básica, Ropajes de peleador, Túnica de aprendiz.\nAccesorios y otros: Brazalete de guerrero, Collar de canalización, Visor certero, Gema de fuego, Gema de hielo, Gema de rayo.",
    "encuentroFinal": "CE01",
    "textoFinal": "El rugido del Dragón Eterno hace temblar la montaña por última vez. Su cuerpo comienza a deshacerse en miles de partículas luminosas que ascienden hacia el cielo. Durante unos instantes, el mundo entero queda en silencio.\n\nLas tormentas desaparecen, los volcanes se apagan y las criaturas corrompidas recuperan su naturaleza. Habéis conseguido detener una amenaza que existía desde antes de la historia.\n\nSin embargo, entre las cenizas queda una pequeña escama dorada que todavía conserva calor. En su interior se distingue un símbolo desconocido. Quizá el Dragón Eterno no era el origen de todo aquello, sino el guardián de algo mucho más antiguo.",
    "combate": "",
    "lugar": "",
    "nodos": [
      {
        "id": "CN01",
        "nodo": 1,
        "nombre": "Ciudad Trostik",
        "descripcion": "Una gran ciudad al sur de la región. Sus habitantes viven apaciblemente gracias al gobierno de los hermanos Kusurik, actuales monarcas de la región.\n\nLa ciudad está llena de vida y actividad, con tiendas y tabernas donde poder pasar el rato.",
        "objetivo": "",
        "alInteractuar": "En la taberna, los héroes encuentran un bardo cantando canciones del reino. Una de ellas, la \"Balada del dragón\" les llama la atención, al decir que en las profundidades del bosque hay un altar sagrado, donde se puede encontrar un arma encantada capaz de debilitar las almas corruptas.",
        "desbloquea": [
          "C01"
        ],
        "combate": ""
      },
      {
        "id": "CN02",
        "nodo": 7,
        "nombre": "Claro del bosque",
        "descripcion": "El bosque XX siempre ha estado rodeado de un halo de misterio. En lo más profundo, un claro deja pasar la luz e ilumina el altar del guardián del bosque.",
        "objetivo": "",
        "alInteractuar": "",
        "desbloquea": [],
        "combate": "CE02"
      },
      {
        "id": "CN15",
        "nodo": 15,
        "nombre": "Santuario del dragón",
        "descripcion": "",
        "objetivo": "Aplacad la ira del Dragón eterno.",
        "alInteractuar": "",
        "desbloquea": [],
        "combate": "CE01"
      }
    ],
    "fijos": [
      {
        "id": "CE01",
        "nombre": "Dragón eterno",
        "nota": "Jefe misión C",
        "enemigos": [
          {
            "familia": "Dragón eterno",
            "rango": 1,
            "n": 1,
            "rangosDesde": [
              15,
              29,
              43
            ]
          }
        ]
      },
      {
        "id": "CE02",
        "nombre": "Grupo de tocones malditos",
        "nota": "",
        "enemigos": [
          {
            "familia": "Tocón maldito",
            "rango": 1,
            "n": 3,
            "rangosDesde": [
              8,
              16,
              24
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "T1",
    "nombre": "Prueba de misión",
    "tipo": "principal",
    "disponibleEn": "",
    "tipoSecundaria": "",
    "idEncuentro": "",
    "objeto": "",
    "descripcion": "Texto bajo el nombre de la misión para seleccionarla",
    "objetivo": "Objetivo principal de la mision",
    "limite": 50,
    "etapas": [
      [
        1,
        5
      ],
      [
        6,
        10
      ],
      [
        11,
        30
      ],
      [
        31,
        50
      ]
    ],
    "alInteractuar": "",
    "desbloquea": "",
    "introduccion": "Texto largo. Lore de la misión",
    "objetosIniciales": "Objetos de inicio de la partida",
    "encuentroFinal": "",
    "textoFinal": "Texto al vencer al jefe final",
    "combate": "",
    "lugar": "",
    "nodos": [],
    "fijos": []
  },
  {
    "id": "C01",
    "nombre": "Las armas encantadas",
    "tipo": "secundaria",
    "disponibleEn": "C",
    "tipoSecundaria": "combate",
    "idEncuentro": "CE02",
    "objeto": "Espada, arco, bastón y guanteletes encantados",
    "descripcion": "En el corazón del bosque se encuentra un altar sagrado. Dicen que aquellos de corazón puro podrán obtener el tesoro que guarda.",
    "objetivo": "Encuentra el altar sagrado y consigue las armas encantadas.",
    "etapas": [],
    "alInteractuar": "",
    "desbloquea": "",
    "introduccion": "",
    "objetosIniciales": "",
    "encuentroFinal": "",
    "textoFinal": "",
    "combate": "",
    "lugar": "",
    "xp": 4,
    "nodos": [],
    "fijos": []
  }
];

