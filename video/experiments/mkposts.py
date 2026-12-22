# writes posts.json: account, file, caption and what the comment bot knows about each video. Then run scripts/build_reel_answers.py
import json, os
T_EN='\n\nPlay free every day, link in bio ⚽\n\n#football #footballquiz #soccer #footballtrivia'; T_ES='\n\nJuega gratis cada día, link en la bio ⚽\n\n#futbol #quizdefutbol #trivia #laliga'
M=['Lionel Messi',['Messi','Leo Messi']];R=['Ronaldo',['R9','Ronaldo Nazario','Ronaldo Nazário','Nazario','Fenomeno']];H=['Thierry Henry',['Henry','Titi']];Z=['Zlatan',['Ibrahimovic','Zlatan Ibrahimovic','Ibra']];HA=['Haaland',['Erling Haaland']];K=['Harry Kane',['Kane']];TO=['Totti',['Francesco Totti']];D=['Dave',[]];CO=['a cone',['cone','traffic cone','the cone']]
MO=['Luka Modrić',['Modric']];IN=['Andrés Iniesta',['Iniesta']];ZI=['Zinedine Zidane',['Zidane','Zizou','Zidan']]
P=[]
def add(i,acc,f,cap,**k): P.append(dict(id=i,account=acc,file=f+'.mp4',caption=cap+(T_ES if acc=='es' else T_EN),**k))
add('imp','main','EN1-find-the-impostor','90 players. One of them is wearing the wrong kit 👀\nComment the square.',game=dict(game='square',cols=10,rows=9,answer='H3'))
add('euro','main','EN2-100-euros-front-three','€100. Pick your front three 💶\nComment them and we\'ll check your maths.',game=dict(game='budget',budget=100,items=[M+[50],R+[45],H+[40],Z+[35],HA+[30],K+[25],TO+[20],D+[10],CO+[5]]))
add('climb','main','EN3-the-climb','Five questions, from Sunday league to the World Cup final 🏆\nHow far did you get? Comment the last answer.',game=dict(game='name',right=[['Oleg Salenko',['Salenko','Salienko']]],wrong=[['Gabriel Batistuta',['Batistuta','Batigol']],['Romário',['Romario']],['Hristo Stoichkov',['Stoichkov','Stoitchkov']],['Jürgen Klinsmann',['Klinsmann']],['Roberto Baggio',['Baggio']],['Bebeto',[]],['Just Fontaine',['Fontaine']],['Eusébio',['Eusebio']],['Miroslav Klose',['Klose']],R,['Roger Milla',['Milla']]]))
add('pause','main','EN4-pause-your-front-three','Pause it. That\'s your front three now 😬\nComment who you got.',game=dict(game='team',items=[M+[99],R+[97],H+[95],Z+[91],HA+[93],K+[90],TO+[90],['Kylian Mbappé',['Mbappe'],94],['Ronaldinho',[],96],['Mohamed Salah',['Salah','Mo Salah'],92],['David Beckham',['Beckham','Becks'],89],ZI+[96],['Kaká',['Kaka'],92],['Robert Lewandowski',['Lewandowski','Lewa'],93],['a goalkeeper',['goalkeeper','keeper','Buffon'],34],D+[11],['the referee',['referee','ref'],22],CO+[3]]))
add('flood','main','EN5-floodlight-reveal','The lights went out before we could show him 🔦\nWho was it?',game=dict(game='name',right=[['Kaká',['Kaka','Ricardo Kaka','Ricardo Izecson']]],wrong=[['Ronaldinho',[]],R,['Rivaldo',[]],['Alexandre Pato',['Pato']],['Cafu',[]],['Dida',[]],['Clarence Seedorf',['Seedorf']],['Andrea Pirlo',['Pirlo']],['Andriy Shevchenko',['Shevchenko','Sheva']],['Paolo Maldini',['Maldini']],['Adriano',[]],['Nani',[]],['David Villa',['Villa']],['Gilberto Silva',[]]]))

import glob
cl=None
for f in glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../daily/2*.json')):
    for x in json.load(open(f,encoding='utf-8'))['questions']:
        if x['id']=='f006': cl=x
V2={6:10,5:30,4:60,3:60,2:85,1:100}
add('worst','main','EN6-worst-contestant-ever','Dave is the worst contestant we\'ve ever had 🤦\nBeat him: name a club that\'s won the Champions League. Rarest wins.',answers=[[a['name'],a.get('aliases',[]),V2[a['fame']]] for a in cl['answers']],
  game=dict(game='words',first=[[['^ (tottenham|spurs|tottenham hotspur) $'],['Dave, is that you? 😂','Dave has entered the comments 🤦']],[['^ (arsenal|the arsenal) $'],['Not yet 😬 Two finals... Try another one.','Arsenal? Still waiting 😬 Have another go.']]]))
add('still','main','EN7-one-fan-isnt-moving','72 fans. One of them isn\'t moving 👀\nComment the square.',game=dict(game='square',cols=9,rows=8,answer='G6'))
CH='champions|copas? de europa|orejona|champion'
NEG=r' (sin|nunca|jamas|no|ninguno|ningun|ni|falta|0|cero) '
add('door','es','ES1-la-regla-secreta','Dentro o fuera. ¿Cuál es la regla secreta? 🚪\nComéntala.',game=dict(game='words',first=[
 [[CH,NEG],['¡Esa es la regla! ✅ Los de dentro nunca ganaron la Champions.','Correcto ✅ Dentro solo entran los que nunca ganaron la Champions.','¡La tienes! ✅ Ni Ronaldo, ni Buffon, ni Ibra, ni Totti la ganaron.']],
 [[CH,' (ganado|ganaron|ganadores|ganar|campeones|tienen|tiene|con) '],['¡Justo al revés! 👀 Mira quién se queda fuera.','Muy cerca, pero al revés 👀']],
 [['^ ('+CH+')( league)? $'],['Vas muy bien... ¿qué pasa con la Champions? 👀']],
 [[' (balon|balones) de oro '],['No es el Balón de Oro 👀 Ronaldo lo ganó y entra; Messi también y se queda fuera.']],
 [[' (mundial|mundiales|copa del mundo) '],['No es el Mundial 👀 Ronaldo lo ganó y entra; Messi también y se queda fuera.']],
 [[' (italia|serie a|calcio) '],['Casi cuela 👀 pero Modrić también ha jugado en Italia y se queda fuera.']],
 [[' (barca|barcelona|barsa) '],['No es el Barça 👀 Ronaldo jugó allí y entra; Messi también y se queda fuera.']],
 [[' (real madrid|madrid) '],['No es el Madrid 👀 Ronaldo jugó allí y entra; Modrić también y se queda fuera.']]]))
add('cunado','es','ES2-el-cunado','Todos tenemos un cuñado así 🍺\nLa última: ¿verdad o mentira?',game=dict(game='words',first=[
 [[' (verdad|verdadero|cierto|true) ',' (mentira|falso|false) '],None],
 [['^ (es |eso es |la ultima es |ultima |4 |la 4 )*(verdad|verdadero|cierto|true|v) '],['¡Verdad! ✅ El Aston Villa ganó la de 1982. El Atleti, ninguna todavía.','Correcto ✅ Villa 1, Atleti 0. Por una vez, el cuñado tenía razón.']],
 [['^ (es |eso es |la ultima es |ultima |4 |la 4 )*(mentira|falso|false|f) '],['Pues es verdad 😅 El Aston Villa ganó la Copa de Europa de 1982. El Atleti, ninguna todavía.','¡El cuñado acertó! 😅 Aston Villa 1 (1982), Atleti 0.']]]))
add('gesto','es','ES3-de-quien-es-este-gesto','¿De quién es este gesto? 🕺\nEl último no lo saca casi nadie.',game=dict(game='name',right=[['Roger Milla',['Milla']]],wrong=[["Samuel Eto'o",['Etoo','Eto o']],['Hugo Sánchez',['Hugo Sanchez']],['René Higuita',['Higuita']],['Lee Sharpe',['Sharpe']],['Finidi George',['Finidi']],['Didier Drogba',['Drogba']],['Peter Crouch',['Crouch']],['Diego Maradona',['Maradona']],['Tim Cahill',['Cahill']]]))
add('trampa','es','ES4-cuatro-trampillas','Cuatro trampillas. Solo uno se salva 🕳️\n¿Quién nunca jugó en Italia?',game=dict(game='name',right=[IN],wrong=[H,MO,R]))
RM=[['Miralem Pjanić',['Pjanic'],30],['Leandro Paredes',['Paredes'],30],['Marquinhos',[],60],['Bojan Krkić',['Bojan','Krkic'],60],['Seydou Keita',['Keita'],60],['Lucas Digne',['Digne'],60],['Thomas Vermaelen',['Vermaelen'],85],['Gabriel Heinze',['Heinze'],85],['Nicolás Burdisso',['Burdisso'],85],['Erik Lamela',['Lamela'],60],['Walter Samuel',['Samuel'],85],['Federico Fazio',['Fazio'],85]]
add('pase','es','ES5-el-pase-imposible','¿Quién jugó con Totti y con Messi? 🔗\nHay más de diez. El más raro gana.',answers=RM)
add('gol','es','ES6-reconstruye-el-gol','¿Reconoces el gol solo por el dibujo? ✏️\nEl segundo te lo dejamos a ti.',game=dict(game='name',right=[ZI],wrong=[['Raúl',['Raul']],['Roberto Carlos',[]],['Luís Figo',['Figo']],['Gareth Bale',['Bale']],['Marco van Basten',['Van Basten']],['Santiago Solari',['Solari']],R,IN]))
add('puertas','es','ES7-el-ultimo-superviviente','100 aficionados, tres puertas. ¿Habrías llegado al final? 🚪\nComenta 1, 2 o 3.',game=dict(game='words',first=[
 [['^ (la |puerta |numero |el )*(2|dos|urss|union sovietica|rusia) $'],['¡La 2! ✅ La URSS ganó la primera Eurocopa, en 1960. Te salvas.','Correcto ✅ URSS, 1960. Eres el último superviviente.']],
 [['^ (la |puerta |numero |el )*(1|uno|espana) $'],['Te estampas 😵 España ganó la segunda, en 1964. Prueba otra puerta.']],
 [['^ (la |puerta |numero |el )*(3|tres|italia) $'],['Pared pintada 😵 Italia ganó la suya en 1968. Prueba otra puerta.']]]))
json.dump(P,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'posts.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
