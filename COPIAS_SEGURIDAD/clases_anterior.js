// Generado automáticamente por ACTUALIZAR_DATOS.bat. No editar a mano.
window.DB = window.DB || {};
DB.classes = [
  {
    "id": "guerrero",
    "name": "Guerrero",
    "lvl": 1,
    "rama": "Guerrero",
    "frm": "—",
    "hp": 10,
    "atq": 8,
    "def": 9,
    "mag": 4,
    "res": 5,
    "dA": 3,
    "dD": 2,
    "dM": 1,
    "dR": 1,
    "phase": 4,
    "passive": "Contraataque: al Contraatacar, tira todos sus dados de ataque en lugar de la mitad.",
    "weapons": [
      "espada",
      "hacha",
      "lanza",
      "maza",
      "martillo"
    ],
    "armors": [
      "pesada"
    ]
  },
  {
    "id": "mago",
    "name": "Mago",
    "lvl": 1,
    "rama": "Mago",
    "frm": "—",
    "hp": 6,
    "atq": 4,
    "def": 5,
    "mag": 10,
    "res": 7,
    "dA": 1,
    "dD": 1,
    "dM": 3,
    "dR": 2,
    "phase": 3,
    "passive": "Reserva arcana: al Defender, reduce la recarga de una habilidad en 2 en vez de 1.",
    "weapons": [
      "bastón",
      "grimorio"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "picaro",
    "name": "Pícaro",
    "lvl": 1,
    "rama": "Pícaro",
    "frm": "—",
    "hp": 7,
    "atq": 10,
    "def": 5,
    "mag": 4,
    "res": 5,
    "dA": 3,
    "dD": 1,
    "dM": 1,
    "dR": 2,
    "phase": 1,
    "passive": "Golpe oportunista: obtiene +1 dado de ataque si es el primero en actuar en la ronda.",
    "weapons": [
      "daga",
      "arco"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "monje",
    "name": "Monje",
    "lvl": 1,
    "rama": "Monje",
    "frm": "—",
    "hp": 8,
    "atq": 8,
    "def": 7,
    "mag": 6,
    "res": 5,
    "dA": 2,
    "dD": 2,
    "dM": 1,
    "dR": 2,
    "phase": 2,
    "passive": "Disciplina: una vez por ronda, puede repetir un dado fallido de ataque o defensa.",
    "weapons": [
      "bastón",
      "nudillos",
      "puño desnudo"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "acorazado",
    "name": "Acorazado",
    "lvl": 2,
    "rama": "Guerrero",
    "frm": "Guerrero",
    "hp": 16,
    "atq": 10,
    "def": 13,
    "mag": 4,
    "res": 5,
    "dA": 3,
    "dD": 3,
    "dM": 1,
    "dR": 1,
    "phase": 4,
    "passive": "Protector: mientras esté adyacente a un aliado, puede recibir 1 punto del daño que iba a recibir ese aliado, una vez por ronda.",
    "weapons": [
      "espada",
      "hacha",
      "lanza",
      "maza",
      "martillo"
    ],
    "armors": [
      "pesada"
    ]
  },
  {
    "id": "paladin",
    "name": "Paladín",
    "lvl": 2,
    "rama": "Guerrero",
    "frm": "Guerrero",
    "hp": 15,
    "atq": 10,
    "def": 9,
    "mag": 8,
    "res": 7,
    "dA": 3,
    "dD": 2,
    "dM": 2,
    "dR": 1,
    "phase": 4,
    "passive": "Imposición de manos: una vez por ronda, puede curar 2 PS a un aliado adyacente.",
    "weapons": [
      "espada",
      "hacha",
      "lanza",
      "maza",
      "martillo"
    ],
    "armors": [
      "pesada"
    ]
  },
  {
    "id": "caballero-runico",
    "name": "Caballero rúnico",
    "lvl": 2,
    "rama": "Guerrero",
    "frm": "Guerrero",
    "hp": 13,
    "atq": 8,
    "def": 7,
    "mag": 10,
    "res": 9,
    "dA": 3,
    "dD": 2,
    "dM": 2,
    "dR": 1,
    "phase": 4,
    "passive": "Arma rúnica: sus ataques físicos pueden resolverse contra la RES en lugar de la DEF..",
    "weapons": [
      "espada",
      "hacha",
      "lanza",
      "maza",
      "martillo"
    ],
    "armors": [
      "pesada"
    ]
  },
  {
    "id": "mago-negro",
    "name": "Mago negro",
    "lvl": 2,
    "rama": "Mago",
    "frm": "Mago",
    "hp": 10,
    "atq": 4,
    "def": 5,
    "mag": 14,
    "res": 9,
    "dA": 1,
    "dD": 1,
    "dM": 3,
    "dR": 3,
    "phase": 3,
    "passive": "Magia destructiva: sus ataques mágicos ignoran 1 éxito de defensa del enemigo.",
    "weapons": [
      "bastón",
      "grimorio"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "mago-blanco",
    "name": "Mago blanco",
    "lvl": 2,
    "rama": "Mago",
    "frm": "Mago",
    "hp": 13,
    "atq": 4,
    "def": 7,
    "mag": 10,
    "res": 13,
    "dA": 1,
    "dD": 1,
    "dM": 3,
    "dR": 3,
    "phase": 3,
    "passive": "Gracia divina: cuando cura a un aliado, este recupera 1 PS adicional.",
    "weapons": [
      "bastón",
      "grimorio"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "erudito",
    "name": "Erudito",
    "lvl": 2,
    "rama": "Mago",
    "frm": "Mago",
    "hp": 13,
    "atq": 6,
    "def": 5,
    "mag": 12,
    "res": 11,
    "dA": 1,
    "dD": 1,
    "dM": 3,
    "dR": 3,
    "phase": 3,
    "passive": "Análisis: al atacar a un enemigo, descubre su debilidad y obtiene +1 dado contra él en su siguiente ataque.",
    "weapons": [
      "bastón",
      "grimorio"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "arquero",
    "name": "Arquero",
    "lvl": 2,
    "rama": "Pícaro",
    "frm": "Pícaro",
    "hp": 11,
    "atq": 12,
    "def": 7,
    "mag": 4,
    "res": 7,
    "dA": 3,
    "dD": 2,
    "dM": 1,
    "dR": 2,
    "phase": 3,
    "passive": "Alcance: añade 1 al alcance máximo del arma equipada.",
    "weapons": [
      "daga",
      "arco"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "asesino",
    "name": "Asesino",
    "lvl": 2,
    "rama": "Pícaro",
    "frm": "Pícaro",
    "hp": 11,
    "atq": 14,
    "def": 6,
    "mag": 4,
    "res": 6,
    "dA": 3,
    "dD": 2,
    "dM": 1,
    "dR": 2,
    "phase": 1,
    "passive": "Ataque letal: cuando ataca a un enemigo que todavía no ha actuado en la ronda, uno de sus dados de ataque que obtenga éxito cuenta como crítico.",
    "weapons": [
      "daga",
      "arco"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "bardo",
    "name": "Bardo",
    "lvl": 2,
    "rama": "Pícaro",
    "frm": "Pícaro",
    "hp": 13,
    "atq": 6,
    "def": 7,
    "mag": 10,
    "res": 9,
    "dA": 3,
    "dD": 1,
    "dM": 2,
    "dR": 2,
    "phase": 2,
    "passive": "Melodía inspiradora: al inicio de su turno, un aliado a 2 casillas obtiene +1 dado en su siguiente ataque.",
    "weapons": [
      "daga",
      "arco"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "peleador",
    "name": "Peleador",
    "lvl": 2,
    "rama": "Monje",
    "frm": "Monje",
    "hp": 15,
    "atq": 12,
    "def": 9,
    "mag": 4,
    "res": 5,
    "dA": 3,
    "dD": 2,
    "dM": 1,
    "dR": 2,
    "phase": 2,
    "passive": "Combate cuerpo a cuerpo: obtiene +1 dado de ataque contra enemigos adyacentes a otros aliados.",
    "weapons": [
      "bastón",
      "nudillos",
      "puño desnudo"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "monje-sanador",
    "name": "Monje sanador",
    "lvl": 2,
    "rama": "Monje",
    "frm": "Monje",
    "hp": 13,
    "atq": 8,
    "def": 7,
    "mag": 6,
    "res": 11,
    "dA": 2,
    "dD": 2,
    "dM": 1,
    "dR": 3,
    "phase": 2,
    "passive": "Manos sanadoras: una vez por ronda, cuando cura a un aliado, recupera 1 PS.",
    "weapons": [
      "bastón",
      "nudillos",
      "puño desnudo"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "monje-mistico",
    "name": "Monje místico",
    "lvl": 2,
    "rama": "Monje",
    "frm": "Monje",
    "hp": 11,
    "atq": 8,
    "def": 5,
    "mag": 12,
    "res": 7,
    "dA": 2,
    "dD": 2,
    "dM": 2,
    "dR": 2,
    "phase": 2,
    "passive": "Canalización: sus ataques mágicos obtienen +1 dado si no se ha movido durante ese turno.",
    "weapons": [
      "bastón",
      "nudillos",
      "puño desnudo"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "coloso",
    "name": "Coloso",
    "lvl": 3,
    "rama": "Guerrero",
    "frm": "Acorazado",
    "hp": 23,
    "atq": 12,
    "def": 15,
    "mag": 4,
    "res": 7,
    "dA": 3,
    "dD": 4,
    "dM": 1,
    "dR": 1,
    "phase": 4,
    "passive": "Inamovible: no puede ser desplazado por habilidades enemigas y reduce en 1 el daño del primer ataque recibido en cada ronda.",
    "weapons": [
      "espada",
      "hacha",
      "lanza",
      "maza",
      "martillo"
    ],
    "armors": [
      "pesada"
    ]
  },
  {
    "id": "campeon-de-guerra",
    "name": "Campeón de guerra",
    "lvl": 3,
    "rama": "Guerrero",
    "frm": "Acorazado",
    "hp": 21,
    "atq": 16,
    "def": 11,
    "mag": 4,
    "res": 5,
    "dA": 4,
    "dD": 3,
    "dM": 1,
    "dR": 1,
    "phase": 3,
    "passive": "Brutalidad: obtiene +1 dado de ataque contra enemigos que tengan la mitad de sus PS o menos.",
    "weapons": [
      "espada",
      "hacha",
      "lanza",
      "maza",
      "martillo"
    ],
    "armors": [
      "pesada"
    ]
  },
  {
    "id": "templario",
    "name": "Templario",
    "lvl": 3,
    "rama": "Guerrero",
    "frm": "Paladín",
    "hp": 19,
    "atq": 14,
    "def": 9,
    "mag": 10,
    "res": 9,
    "dA": 4,
    "dD": 2,
    "dM": 2,
    "dR": 1,
    "phase": 4,
    "passive": "Luz redentora: al atacar, puede sacrificar 1 éxito neto para curar 2 PS a un aliado adyacente.",
    "weapons": [
      "espada",
      "hacha",
      "lanza",
      "maza",
      "martillo"
    ],
    "armors": [
      "pesada"
    ]
  },
  {
    "id": "guardian-de-luz",
    "name": "Guardián de luz",
    "lvl": 3,
    "rama": "Guerrero",
    "frm": "Paladín",
    "hp": 23,
    "atq": 10,
    "def": 13,
    "mag": 10,
    "res": 11,
    "dA": 3,
    "dD": 3,
    "dM": 2,
    "dR": 1,
    "phase": 4,
    "passive": "Baluarte sagrado: puede recibir voluntariamente un ataque dirigido contra un aliado adyacente.",
    "weapons": [
      "espada",
      "hacha",
      "lanza",
      "maza",
      "martillo"
    ],
    "armors": [
      "pesada"
    ]
  },
  {
    "id": "espadachin-arcano",
    "name": "Espadachín arcano",
    "lvl": 3,
    "rama": "Guerrero",
    "frm": "Caballero rúnico",
    "hp": 16,
    "atq": 14,
    "def": 7,
    "mag": 12,
    "res": 7,
    "dA": 4,
    "dD": 2,
    "dM": 2,
    "dR": 1,
    "phase": 4,
    "passive": "Hoja encantada: una vez por ronda, al causar al menos 1 daño con un ataque físico, aplica el estado de la gema tantas rondas como éxitos netos (máx. 3).",
    "weapons": [
      "espada",
      "hacha",
      "lanza",
      "maza",
      "martillo"
    ],
    "armors": [
      "pesada"
    ]
  },
  {
    "id": "caballero-de-la-tormenta",
    "name": "Caballero de la tormenta",
    "lvl": 3,
    "rama": "Guerrero",
    "frm": "Caballero rúnico",
    "hp": 19,
    "atq": 12,
    "def": 7,
    "mag": 14,
    "res": 9,
    "dA": 3,
    "dD": 2,
    "dM": 3,
    "dR": 1,
    "phase": 4,
    "passive": "Descarga: al conseguir 3 o más éxitos netos en un ataque mágico, inflige 1 daño adicional.",
    "weapons": [
      "espada",
      "hacha",
      "lanza",
      "maza",
      "martillo"
    ],
    "armors": [
      "pesada"
    ]
  },
  {
    "id": "archimago",
    "name": "Archimago",
    "lvl": 3,
    "rama": "Mago",
    "frm": "Mago negro",
    "hp": 14,
    "atq": 4,
    "def": 5,
    "mag": 16,
    "res": 11,
    "dA": 1,
    "dD": 1,
    "dM": 4,
    "dR": 3,
    "phase": 3,
    "passive": "Maestría arcana: el primer dado de cada ataque mágico que obtenga éxito cuenta como crítico.",
    "weapons": [
      "bastón",
      "grimorio"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "brujo",
    "name": "Brujo",
    "lvl": 3,
    "rama": "Mago",
    "frm": "Mago negro",
    "hp": 14,
    "atq": 6,
    "def": 7,
    "mag": 14,
    "res": 13,
    "dA": 1,
    "dD": 1,
    "dM": 3,
    "dR": 4,
    "phase": 3,
    "passive": "Maldición: al impactar con magia, el enemigo pierde 1 dado de ataque en su siguiente turno.",
    "weapons": [
      "bastón",
      "grimorio"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "sacerdote",
    "name": "Sacerdote",
    "lvl": 3,
    "rama": "Mago",
    "frm": "Mago blanco",
    "hp": 19,
    "atq": 6,
    "def": 7,
    "mag": 12,
    "res": 15,
    "dA": 1,
    "dD": 1,
    "dM": 3,
    "dR": 4,
    "phase": 3,
    "passive": "Protección divina: los aliados adyacentes obtienen +1 dado de resistencia mágica.",
    "weapons": [
      "bastón",
      "grimorio"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "oraculo",
    "name": "Oráculo",
    "lvl": 3,
    "rama": "Mago",
    "frm": "Mago blanco",
    "hp": 19,
    "atq": 6,
    "def": 7,
    "mag": 12,
    "res": 13,
    "dA": 1,
    "dD": 1,
    "dM": 4,
    "dR": 3,
    "phase": 2,
    "passive": "Premonición: una vez por ronda, puede repetir un dado de defensa fallido propio o de un aliado situado a 2 casillas.",
    "weapons": [
      "bastón",
      "grimorio"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "sabio",
    "name": "Sabio",
    "lvl": 3,
    "rama": "Mago",
    "frm": "Erudito",
    "hp": 16,
    "atq": 6,
    "def": 7,
    "mag": 14,
    "res": 13,
    "dA": 1,
    "dD": 1,
    "dM": 4,
    "dR": 3,
    "phase": 3,
    "passive": "Conocimiento profundo: una vez por ataque mágico, puede repetir un dado fallido.",
    "weapons": [
      "bastón",
      "grimorio"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "cronomante",
    "name": "Cronomante",
    "lvl": 3,
    "rama": "Mago",
    "frm": "Erudito",
    "hp": 14,
    "atq": 6,
    "def": 7,
    "mag": 12,
    "res": 15,
    "dA": 1,
    "dD": 2,
    "dM": 3,
    "dR": 3,
    "phase": 3,
    "passive": "Distorsión temporal: una vez por ronda, puede repetir hasta 3 dados de una tirada que le afecte.",
    "weapons": [
      "bastón",
      "grimorio"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "francotirador",
    "name": "Francotirador",
    "lvl": 3,
    "rama": "Pícaro",
    "frm": "Arquero",
    "hp": 16,
    "atq": 16,
    "def": 7,
    "mag": 6,
    "res": 9,
    "dA": 4,
    "dD": 2,
    "dM": 1,
    "dR": 2,
    "phase": 3,
    "passive": "Tiro preciso: añade 2 al alcance del arma a distancia equipada. El primer dado de ataque que obtenga éxito cuenta como crítico.",
    "weapons": [
      "daga",
      "arco"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "arquero-runico",
    "name": "Arquero rúnico",
    "lvl": 3,
    "rama": "Pícaro",
    "frm": "Arquero",
    "hp": 19,
    "atq": 12,
    "def": 7,
    "mag": 12,
    "res": 9,
    "dA": 3,
    "dD": 2,
    "dM": 2,
    "dR": 2,
    "phase": 3,
    "passive": "Flecha encantada: sus ataques a distancia pueden ser mágicos en lugar de físicos.",
    "weapons": [
      "daga",
      "arco"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "verdugo",
    "name": "Verdugo",
    "lvl": 3,
    "rama": "Pícaro",
    "frm": "Asesino",
    "hp": 14,
    "atq": 16,
    "def": 6,
    "mag": 4,
    "res": 7,
    "dA": 4,
    "dD": 2,
    "dM": 1,
    "dR": 2,
    "phase": 2,
    "passive": "Ejecución: obtiene +2 dados de ataque contra enemigos que tengan un tercio de sus PS o menos.",
    "weapons": [
      "daga",
      "arco"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "ninja",
    "name": "Ninja",
    "lvl": 3,
    "rama": "Pícaro",
    "frm": "Asesino",
    "hp": 14,
    "atq": 14,
    "def": 6,
    "mag": 10,
    "res": 7,
    "dA": 3,
    "dD": 2,
    "dM": 2,
    "dR": 2,
    "phase": 1,
    "passive": "Evasión: una vez por ronda, puede repetir hasta 2 dados de defensa fallidos.",
    "weapons": [
      "daga",
      "arco"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "trovador",
    "name": "Trovador",
    "lvl": 3,
    "rama": "Pícaro",
    "frm": "Bardo",
    "hp": 16,
    "atq": 8,
    "def": 7,
    "mag": 12,
    "res": 11,
    "dA": 3,
    "dD": 1,
    "dM": 2,
    "dR": 3,
    "phase": 2,
    "passive": "Armonía: al inicio de su turno, puede conceder +1 dado de ataque o defensa a un aliado situado a 2 casillas.",
    "weapons": [
      "daga",
      "arco"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "juglar",
    "name": "Juglar",
    "lvl": 3,
    "rama": "Pícaro",
    "frm": "Bardo",
    "hp": 19,
    "atq": 10,
    "def": 9,
    "mag": 12,
    "res": 9,
    "dA": 3,
    "dD": 2,
    "dM": 2,
    "dR": 2,
    "phase": 3,
    "passive": "Improvisación: una vez por ronda, puede repetir un dado fallido de cualquier aliado situado a 2 casillas.",
    "weapons": [
      "daga",
      "arco"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "maestro-del-puno",
    "name": "Maestro del puño",
    "lvl": 3,
    "rama": "Monje",
    "frm": "Peleador",
    "hp": 21,
    "atq": 16,
    "def": 9,
    "mag": 4,
    "res": 7,
    "dA": 4,
    "dD": 2,
    "dM": 1,
    "dR": 2,
    "phase": 2,
    "passive": "Combo: si consigue 3 o más éxitos netos en un ataque, obtiene +1 dado en su siguiente ataque.",
    "weapons": [
      "bastón",
      "nudillos",
      "puño desnudo"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "sombra",
    "name": "Sombra",
    "lvl": 3,
    "rama": "Monje",
    "frm": "Peleador",
    "hp": 16,
    "atq": 14,
    "def": 7,
    "mag": 4,
    "res": 7,
    "dA": 4,
    "dD": 2,
    "dM": 1,
    "dR": 2,
    "phase": 1,
    "passive": "Desvanecerse: si derrota a un enemigo, puede desplazarse hasta 2 casillas sin provocar efectos enemigos.",
    "weapons": [
      "bastón",
      "nudillos",
      "puño desnudo"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "sanador-marcial",
    "name": "Sanador marcial",
    "lvl": 3,
    "rama": "Monje",
    "frm": "Monje sanador",
    "hp": 21,
    "atq": 10,
    "def": 9,
    "mag": 10,
    "res": 11,
    "dA": 3,
    "dD": 2,
    "dM": 1,
    "dR": 3,
    "phase": 2,
    "passive": "Pulso vital: al realizar un ataque físico, puede sacrificar 1 éxito neto para recuperar 2 PS.",
    "weapons": [
      "bastón",
      "nudillos",
      "puño desnudo"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "asceta",
    "name": "Asceta",
    "lvl": 3,
    "rama": "Monje",
    "frm": "Monje sanador",
    "hp": 23,
    "atq": 8,
    "def": 11,
    "mag": 8,
    "res": 13,
    "dA": 2,
    "dD": 3,
    "dM": 1,
    "dR": 3,
    "phase": 2,
    "passive": "Serenidad: reduce en 1 el daño del primer ataque recibido en cada ronda.",
    "weapons": [
      "bastón",
      "nudillos",
      "puño desnudo"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "puno-elemental",
    "name": "Puño elemental",
    "lvl": 3,
    "rama": "Monje",
    "frm": "Monje místico",
    "hp": 19,
    "atq": 12,
    "def": 7,
    "mag": 14,
    "res": 9,
    "dA": 3,
    "dD": 2,
    "dM": 2,
    "dR": 2,
    "phase": 2,
    "passive": "Infusión elemental: sus ataques físicos pueden añadir 1 dado mágico a la tirada de ataque.",
    "weapons": [
      "bastón",
      "nudillos",
      "puño desnudo"
    ],
    "armors": [
      "ligera"
    ]
  },
  {
    "id": "iluminado",
    "name": "Iluminado",
    "lvl": 3,
    "rama": "Monje",
    "frm": "Monje místico",
    "hp": 19,
    "atq": 10,
    "def": 9,
    "mag": 14,
    "res": 11,
    "dA": 2,
    "dD": 2,
    "dM": 2,
    "dR": 3,
    "phase": 2,
    "passive": "Equilibrio espiritual: una vez por ronda, puede repetir un dado fallido de ataque y uno de defensa.",
    "weapons": [
      "bastón",
      "nudillos",
      "puño desnudo"
    ],
    "armors": [
      "ligera"
    ]
  }
];

