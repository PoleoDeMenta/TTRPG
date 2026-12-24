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
    "id": "lago",
    "nombre": "Lago",
    "encuentro": 5,
    "familias": [
      [
        "Limo",
        "1-6"
      ],
      [
        "Acuática",
        "7-10"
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
    "id": "libre",
    "nombre": "Libre (sin misión)",
    "tipo": "",
    "disponibleEn": "",
    "tipoSecundaria": "",
    "idEncuentro": "",
    "objeto": "",
    "descripcion": "",
    "objetivo": "",
    "limite": 50,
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
    "id": "A",
    "nombre": "El bosque que se apaga",
    "tipo": "principal",
    "disponibleEn": "",
    "tipoSecundaria": "",
    "idEncuentro": "",
    "objeto": "",
    "descripcion": "El bosque de las hadas está en peligro. Un poder oscuro está consumiendo su magia y su guardián, el árbol de las hadas, está corrompiendo el bosque.",
    "objetivo": "Salva el bosque de las hadas poniendo fin al poder oscuro que lo asola.",
    "limite": 23,
    "etapas": [
      [
        1,
        9
      ],
      [
        10,
        16
      ],
      [
        17,
        23
      ]
    ],
    "alInteractuar": "",
    "desbloquea": "",
    "introduccion": "",
    "objetosIniciales": "Armas: Espada de madera, Bastón de aprendiz, Daga de cobre, Nudilleras de bronce.\nArmaduras: Ropa de viajero, Armadura básica, Ropajes de peleador, Túnica de aprendiz.\nAccesorios y otros: Brazalete de guerrero, Collar de canalización, Visor certero, Gema de fuego, Gema de hielo, Gema de rayo.",
    "encuentroFinal": "AE02",
    "textoFinal": "La podredumbre retrocede y las luces de las hadas vuelven a encenderse en el bosque. Alba está a salvo.",
    "combate": "",
    "lugar": "",
    "nodos": [
      {
        "id": "AN01",
        "nodo": 1,
        "nombre": "Ciudad de las hadas",
        "descripcion": "Los habitantes de la ciudad nos cuentan que el bosque está perdiendo su magia.",
        "objetivo": "Investiga qué está provocando la corrupción.",
        "alInteractuar": "",
        "desbloquea": [],
        "combate": ""
      },
      {
        "id": "AN04",
        "nodo": 4,
        "nombre": "Corazón de Lumen",
        "descripcion": "El aire huele a podredumbre. En el centro del bosque se alza el árbol de las hadas, marchito.",
        "objetivo": "",
        "alInteractuar": "",
        "desbloquea": [],
        "combate": "AE02"
      },
      {
        "id": "AN03",
        "nodo": 5,
        "nombre": "Aldea Karik",
        "descripcion": "Los héroes llegan a la pequeña aldea Karik, al pie de la montaña, donde deciden descansar. Algunos habitantes están inquietos, quizás deberían preguntar a los aldeanos…",
        "objetivo": "",
        "alInteractuar": "Una anciana os cuenta que la serpiente del lago Hessa, antes pacífica, ahora ataca a quien se acerca. También os habla de un objeto muy preciado escondido en Juncal.",
        "desbloquea": [
          "A01",
          "A03"
        ],
        "combate": ""
      },
      {
        "id": "AN02",
        "nodo": 7,
        "nombre": "Lago Hessa",
        "descripcion": "El agua del lago está oscura y su guardián parece haberse vuelto hostil.",
        "objetivo": "Descubre qué le ha ocurrido al guardián.",
        "alInteractuar": "",
        "desbloquea": [],
        "combate": ""
      },
      {
        "id": "AN05",
        "nodo": 8,
        "nombre": "Juncal",
        "descripcion": "Una pequeña aldea entre juncos, junto al lago.",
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
              4,
              8,
              12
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
              6,
              12,
              17
            ]
          },
          {
            "familia": "Tocón maldito",
            "rango": 1,
            "n": 2,
            "rangosDesde": [
              8,
              14,
              18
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
    "descripcion": "El espíritu guardián del lago Hessa, la serpiente Nessa, se ha enfurecido debido a la corrupción del bosque. Debemos calmar su ira antes de que sea demasiado tarde.",
    "objetivo": "Enfréntate y derrota a Nessa, guardián del lago.",
    "limite": 12,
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
    "id": "A03",
    "nombre": "El objeto escondido",
    "tipo": "secundaria",
    "disponibleEn": "A",
    "tipoSecundaria": "objeto",
    "idEncuentro": "",
    "objeto": "Gema arcana",
    "descripcion": "Dicen que en Juncal se guarda un objeto muy preciado.",
    "objetivo": "Encuentra el objeto en Juncal.",
    "etapas": [],
    "alInteractuar": "",
    "desbloquea": "",
    "introduccion": "",
    "objetosIniciales": "",
    "encuentroFinal": "",
    "textoFinal": "",
    "combate": "",
    "lugar": "AN05",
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
        "alInteractuar": "En la cantera en lo alto de la montaña os encontráis con un joven aventurero. Os advierte que la mina abandonada est´acumulando una enorme cantidad de calor y cree saber el por qué. Aun así os advierte del peligro de entrar en ella.",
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
    "disponibleDesde": 3,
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
    "id": "T1",
    "nombre": "Prueba de misión",
    "tipo": "principal",
    "disponibleEn": "",
    "tipoSecundaria": "",
    "idEncuentro": "",
    "objeto": "",
    "descripcion": "",
    "objetivo": "",
    "limite": 36,
    "etapas": [
      [
        1,
        9
      ],
      [
        10,
        16
      ],
      [
        17,
        23
      ],
      [
        24,
        36
      ]
    ],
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
  }
];

