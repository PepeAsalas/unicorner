# writes audio.json: what is said and heard in each video, in seconds (keep in step with exp.html and more.js)
import json,os
EN=[[0,'en']]
end_en=lambda t:[t,"Play free. Link in bio."];end_es=lambda t:[t,"Juega gratis. Link en la bio."]
A={}
A['still']=dict(dur=31,by='en',crowd=.10,say=[[.1,"One fan isn't moving. Which one?"],[5.05,"There. Wrong end, mate."],[7.1,"Harder. And pausing won't help."],[15.65,"Phone battery, one percent."],[17.7,"Now the impossible one. Seventy-two fans."],[27.05,"Found him? Comment the square."],end_en(29.4)],
 ticks=[[2.5,5],[12,15.6],[23,27]],fx=[[5,'ding'],[6.6,'whoosh'],[15.6,'ding'],[17.2,'whoosh'],[27,'coin']])
A['imp']=dict(dur=31.2,by='en',crowd=.05,say=[[.1,"One of these players is an impostor."],[4.55,"There!"],[6.2,"Fifty-six players. Look at everything."],[15.35,"Wrong socks!"],[17.2,"Now the impossible one. Ninety players."],[26.55,"Found it? Comment the square."],end_en(29.6)],
 ticks=[[2.5,4.5],[12,15.3],[22.5,26.5]],fx=[[4.5,'ding'],[5.8,'whoosh'],[15.3,'ding'],[16.8,'whoosh'],[26.5,'coin']])
ST=[0,2.3,4.4,6.4,8.3,10.1,11.9];DE=[1.15,.95,.95,.85,.85,.85,3.1];NM=[('br','Ronaldo Nazário'),('esn','Messi'),('it','Buffon'),('esn','Iniesta'),('sv','Ibrahimović'),('hr','Modrić'),('it','Totti')]
say=[];fx=[]
for i,(s,d,(v,n)) in enumerate(zip(ST,DE,NM)):
    ok=i%2==0;say.append([round(s+.08,2),[[v,n]],1.2 if i==0 else 1.75 if i==4 else 1.1])
    if i==6:say.append([s+1.1,[['ho','¿Tú qué dices?']],1.1])
    say.append([round(s+d+.12,2),[['ho','Dentro.' if ok else 'Fuera.']],1.15]);fx.append([round(s+d,2),'ding' if ok else 'buzz'])
say+=[[16.3,"¿Ya la tienes? Comenta la regla."],end_es(18.9)]
A['door']=dict(dur=21.2,by='es',crowd=.03,say=say,fx=fx+[[16.2,'coin']],ticks=[[13.6,15]])
A['euro']=dict(dur=24,by='en',crowd=.04,say=[[.1,"You've got a hundred euros. Pick your front three."],[7.2,[['en',"I'll take"],['esn','Messi.']]],[8.75,[['en','And'],['br','Ronaldo.']]],[10.0,"Five euros left."],[11.4,"A traffic cone. Perfect."],[14.6,[['fr','Henry.']]],[15.5,[['sv','Zlatan.']]],[16.4,[['gb','Kane.']]],[18.1,"Who's your three? Comment them. We'll check your maths."],end_en(21.7)],
 ticks=[[3.6,6.8]],fx=[[7.2,'coin'],[8.7,'coin'],[9.9,'buzz'],[11.3,'coin'],[12.9,'cheer'],[14.6,'coin'],[15.5,'coin'],[16.4,'coin'],[18,'pop']])
CT=[0,4.8,9.6,14.6,20.2,27.6]
A['climb']=dict(dur=30,by='en',crowd=.05,say=[[.1,"Level one. How many players start for a team?",1.15],[3.5,"Eleven."],[4.9,"Level two. Who won the 2022 World Cup?",1.2],[8.3,[['esn','Argentina.']]],[9.7,"Level three. Who has the most Champions Leagues?",1.2],[13.3,[['esn','Real Madrid.']]],[14.7,"Level four. Who scored the winner in the 2010 World Cup final?",1.2],[18.9,[['esn','Iniesta.']]],[20.3,"The final. Who scored five goals in one game at USA 94?",1.15],[24.9,"Know it? Comment it. No googling."],end_en(27.7)],
 ticks=[[2.5,3.4],[7.4,8.2],[12.4,13.2],[18.4,18.8],[23.8,24.8]],fx=[[3.45,'ding'],[4.8,'whoosh'],[8.25,'ding'],[9.6,'whoosh'],[13.25,'ding'],[14.6,'whoosh'],[18.85,'ding'],[18.9,'cheer'],[20.2,'whistle'],[24.8,'coin']])
A['pause']=dict(dur=19.4,by='en',crowd=.02,say=[[.1,"Pause now. That's your front three."],[5,"Go on. Pause it."],[13.3,"Ours is terrible."],[14.9,"What did you get? Comment it."],end_en(17.3)],
 fx=[[round(i*.2,2),'tick' if i%2 else 'tock'] for i in range(66)]+[[13.2,'thud'],[13.6,'buzz']])
A['flood']=dict(dur=27.4,by='en',crowd=.035,say=[[.1,"Who is it? Guess before the lights come on."],[3.1,"Second in the 2003 Ballon d'Or."],[5.7,"A hundred and seventy-five Premier League goals.",1.2],[8.45,"Arsenal's top scorer ever.",1.15],[10.8,[['fr','Thierry Henry!']]],[13.1,"Next one. Won the World Cup at twenty."],[16.1,"Then the Champions League, in Milan."],[18.9,"And finished up in Orlando."],[21.8,"Ah. The power went out. Who was it? Comment the name.",1.15],end_en(25.1)],
 fx=[[3,'pop'],[5.6,'pop'],[8,'pop'],[10.4,'clunk'],[10.7,'cheer'],[13,'clunk'],[13.4,'pop'],[16,'pop'],[18.8,'pop'],[21.4,'zap']])
A['worst']=dict(dur=32,by='host',crowd=.02,say=[[.1,"Name a club that's won the Champions League."],[3.15,[['dave','Tottenham!']]],[4.7,"No, Dave."],[6.6,"Who has won the most World Cups?"],[9.15,[['dave',"England. It's coming home."]]],[11.6,"It is not."],[13.4,"Just... name a goalkeeper."],[15.75,[['dave','Harry Kane!']]],[17.2,"Oh, Dave."],[18.45,[['dave',"Spurs against Asteras. 2014."]],1.3],[21.05,[['dave','He went in goal!']]],[22.6,"He's... right."],[25.1,"Beat Dave. Name a club that's won the Champions League. Rarest answer wins.",1.2],[29.7,"Play free. Link in bio."]],
 fx=[[4.5,'buzz'],[11.3,'buzz'],[17,'buzz'],[22.4,'ding'],[22.5,'cheer'],[25,'pop']])
A['cunado']=dict(dur=27.6,by='cu',crowd=.03,say=[[.1,"España solo tiene un Mundial."],[3.6,[['es','Mentira.']]],[4.6,"Bueno, ese no lo vi."],[6.1,"El Barça tiene más Champions que el Madrid."],[9.6,[['es','Mentira.']]],[10.5,"Ya, pero las antiguas no cuentan.",1.25],[12.5,"Nadie tiene más Eurocopas que España."],[16,[['es','Verdad.']]],[16.8,"Si es que yo de esto sé."],[18.7,"El Aston Villa tiene más Copas de Europa que el Atleti."],[22.7,[['es','¿Verdad o mentira? Coméntalo.']]],[25.3,[['es','Juega gratis. Link en la bio.']]]],
 fx=[[3.5,'buzz'],[9.5,'buzz'],[15.9,'ding'],[22.6,'coin']],ticks=[[2.5,3.5],[8.9,9.4],[14.9,15.9]])
A['gesto']=dict(dur=25.8,by='es',crowd=.05,say=[[.1,"¿De quién es este gesto?"],[3.7,[['no','Haaland!']]],[5.5,"¿Y este?"],[9.1,[['fr','Mbappé !']]],[10.9,"Este es más viejo."],[14.5,[['br','Bebeto!']]],[16.7,"El último. Italia 90, con treinta y ocho años."],[20.5,"¿Quién bailaba así? Comenta el nombre."],end_es(23.5)],
 ticks=[[2.1,3.6],[7.5,9],[12.9,14.4]],fx=[[3.6,'ding'],[3.7,'cheer'],[5.4,'whoosh'],[9,'ding'],[9.1,'cheer'],[10.8,'whoosh'],[14.4,'ding'],[14.5,'cheer'],[16.6,'whoosh'],[20.4,'coin']])
A['trampa']=dict(dur=24.4,by='es',crowd=.03,say=[[.1,"¿Quién ganó el Balón de Oro?"],[5.75,[['es','Se salva'],['hr','Modrić.']]],[7.5,"¿Quién ganó un Mundial?"],[13.15,[['es','Se salva'],['it','Totti.']]],[14.9,"¿Quién nunca jugó en Italia?"],[19.3,"¿Quién se salva? Comenta el nombre."],end_es(22.1)],
 ticks=[[2.1,3.6],[9.5,11],[16.9,18.4]],fx=[x for r in(0,7.4) for x in [[r+3.9,'clunk'],[r+3.98,'fall'],[r+4.5,'clunk'],[r+4.58,'fall'],[r+5.1,'clunk'],[r+5.18,'fall'],[r+5.65,'ding']]]+[[19.2,'coin']])
A['pase']=dict(dur=24.4,by='es',crowd=.04,say=[[.1,[['es','¿Quién jugó con'],['no','Haaland'],['es','y con'],['esn','Messi?']]],[4.25,[['pl','Lewandowski.']]],[5.4,"No. Con ninguno."],[6.95,[['de','Gündoğan.']]],[8.0,"Llegó sin Messi."],[9.65,[['esn','Julián Álvarez.']]],[10.9,"City y Argentina."],[14.3,[['es','Ahora tú. ¿Quién jugó con'],['it','Totti'],['es','y con Messi?']]],[17.8,"Hay más de diez. Comenta uno: el más raro gana."],end_es(22.1)],
 ticks=[[2.7,4.2]],fx=[[5.1,'buzz'],[7.8,'buzz'],[10.5,'kick'],[11.1,'kick'],[11.7,'kick'],[12.2,'cheer'],[14.2,'whoosh'],[17.4,'coin']])
A['gol']=dict(dur=25.4,by='es',crowd=.06,say=[[.1,"¿Qué gol es?"],[3.6,"Minuto ciento dieciséis."],[6.0,"En la prórroga."],[8.7,[['esn','¡Iniesta!']]],[9.9,"Final del Mundial 2010."],[13.1,"Ahora uno sin respuesta."],[15.9,"En Glasgow. Y de volea."],[19.3,"¿Quién marcó este gol? Comenta el nombre."],end_es(23.1)],
 fx=[[.9,'kick'],[2.4,'kick'],[3,'cheer'],[6.2,'kick'],[7.7,'kick'],[8.6,'ding'],[8.65,'cheer'],[13,'whoosh'],[13.7,'kick'],[14.9,'kick'],[16.5,'kick'],[17,'cheer'],[19.2,'coin'],[20.2,'kick'],[21.8,'kick']])
ps=[];Q=["Cien aficionados. ¿Quién ganó el Mundial 2026?","Quedan sesenta y uno. ¿Quién tiene más Champions?","Veinticuatro. ¿Quién ganó la Euro 2004?","Seis. ¿Quién ganó la primera Eurocopa?"];AN=['España.','Milan.','Grecia.']
for i,q in enumerate(Q):
    t=[0,5.8,11.6,17.4][i];ps.append([round(t+.08,2),q,1.25])
    if i<3:ps.append([round(t+4.1,2),[['it' if i==1 else 'es',AN[i]]]])
A['puertas']=dict(dur=26,by='es',crowd=.05,say=ps+[[21.1,"¿Qué puerta? Comenta uno, dos o tres."],end_es(23.7)],ticks=[],fx=[x for t in(0,5.8,11.6) for x in [[t+3,'whoosh'],[t+3.75,'thud'],[t+3.8,'ding'],[t+3.95,'thud'],[t+5.75,'whoosh']]]+[[21,'coin']])
json.dump(A,open(os.path.dirname(os.path.abspath(__file__))+'/audio.json','w'),ensure_ascii=False,indent=0)
