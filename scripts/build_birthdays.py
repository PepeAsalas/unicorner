#!/usr/bin/env python3
"""Birthday bot list: bot/birthdays.json, the best-known footballers born on each day of the year (MM-DD -> top 12).

Built from a Wikidata dump of footballers with a day-precise birth date (raw.json: id, name, born, sitelinks) and their
English descriptions (info.json). Ranked by the number of Wikipedia languages with a page on them, x1.6 if they appear
in Unicorner's own questions, x0.4 if best known as a manager, x0.6 for Japanese players on fewer than 60 Wikipedias. People who share a name with a more famous footballer
(the Colombian Luis Suárez) and people with serious controversies are left out.
usage: python3 scripts/build_birthdays.py raw.json info.json
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from inout_players import known_names, n  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# convictions or charges for violence or sexual offences: never in a reply
BAN = {'Dani Alves', 'Robinho', 'Ched Evans', 'Adam Johnson', 'Jérôme Boateng', 'Mason Greenwood', 'Thomas Partey', 'Benjamin Mendy',
       'Marlon King', 'Lee Hughes', 'Achraf Hakimi', 'Hrant Dink'}
# best known as managers (most did play): pushed down, not left out
COACH = set('''Harry Redknapp|Tito Vilanova|Hajime Moriyasu|Arne Slot|Christophe Galtier|Luigi Delneri|Helmut Schön|Vittorio Pozzo|Alex Ferguson|
Arsène Wenger|José Mourinho|Rafael Benítez|Pep Guardiola|Jürgen Klopp|Carlo Ancelotti|Fabio Capello|Marcello Lippi|Arrigo Sacchi|Louis van Gaal|
Guus Hiddink|Bobby Robson|Brian Clough|Bill Shankly|Bob Paisley|Matt Busby|Sven-Göran Eriksson|Roy Hodgson|Sam Allardyce|Tony Pulis|David Moyes|
Mauricio Pochettino|Antonio Conte|Massimiliano Allegri|Maurizio Sarri|Thomas Tuchel|Julian Nagelsmann|Hansi Flick|Joachim Löw|Vicente del Bosque|
Luis Enrique|Unai Emery|Mikel Arteta|Erik ten Hag|Ralf Rangnick|Jupp Heynckes|Ottmar Hitzfeld|Otto Rehhagel|Marcelo Bielsa|César Luis Menotti|
Carlos Bilardo|Luiz Felipe Scolari|Tite|Telê Santana|Gérard Houllier|Claudio Ranieri|Gian Piero Gasperini|Luciano Spalletti|Rudi Garcia|Lucien Favre|
Jorge Jesus|Fernando Santos|Óscar Tabárez|Gerardo Martino|Jorge Sampaoli|Ernesto Valverde|Quique Setién|Julen Lopetegui|Graham Potter|Eddie Howe|
Sean Dyche|Neil Warnock|Martin O'Neill|Lionel Scaloni|Ange Postecoglou|Enzo Maresca|Rúben Amorim|Andoni Iraola|Oliver Glasner|Nuno Espírito Santo|
Marco Silva|Paulo Fonseca|Helenio Herrera|Nereo Rocco|Rinus Michels|Ernst Happel|Béla Guttmann|Herbert Chapman|Alf Ramsey|Jock Stein|
Valeriy Lobanovskyi|Giovanni Trapattoni|Dettmar Cramer|Udo Lattek|Hennes Weisweiler|Felix Magath|Zdeněk Zeman|Luigi Simoni|Bora Milutinović|
Carlos Alberto Parreira|Héctor Cúper|Manuel Pellegrini|Steve McClaren|Alan Pardew|Mick McCarthy|Gareth Southgate|Raymond Domenech|Hervé Renard|
Bert van Marwijk|Dick Advocaat|Leo Beenhakker|Morten Olsen|Lars Lagerbäck|Francisco Maturana|Javier Aguirre|Ricardo La Volpe|Juande Ramos|
Luis Aragonés|Javier Clemente|Joaquín Caparrós|Gregorio Manzano|Imanol Alguacil|José Bordalás|Hans-Dieter Flick|Niko Kovač|Marco Rose|Edin Terzić|
Domenico Tedesco|Roberto Martínez|Ronald Koeman|Frank de Boer|Peter Bosz|Steve Clarke|Brendan Rodgers|Michael O'Neill|Thomas Frank|Vítor Pereira|Mircea Lucescu|Zlatko Dalić|Tony Popovic|Slaven Bilić|Paulo Bento|Carlos Queiroz|Ståle Solbakken|Avram Grant|Phil Neville|Walter Mazzarri|Stefano Pioli|Vincenzo Montella|Eusebio Di Francesco|Sinisa Mihajlović'''.replace('\n', '').split('|'))


def main(raw_f, info_f):
    known = known_names()
    raw, info = json.load(open(raw_f, encoding='utf-8')), json.load(open(info_f, encoding='utf-8'))
    rows = {}
    for m in raw.values():
        for x in m:
            rows.setdefault(x['id'], x)
    rows = [x for x in rows.values() if not re.match(r'^Q\d+$', x['name'])]
    best = {}
    for x in rows:
        k = x['name'].lower()
        if k not in best or x['sl'] > best[k]['sl']:
            best[k] = x
    out = {}
    for x in rows:
        if x['name'] in BAN or best[x['name'].lower()]['id'] != x['id'] or 'journalist' in info.get(x['id'], {}).get('d', '').lower():
            continue
        d, k = info.get(x['id'], {}).get('d', ''), n(x['name']) in known
        # J-League players get many Wikipedia language pages without being widely known abroad: x0.6 below 60 languages
        x['score'] = x['sl'] * (1.6 if k else 1) * (0.4 if x['name'] in COACH else 1) * (0.6 if d.startswith('Japanese') and x['sl'] < 60 else 1)
        out.setdefault(x['born'][5:10], []).append(x)
    res = {k: [[x['name'], int(x['born'][:4]), True] for x in sorted(v, key=lambda x: -x['score'])[:12]] for k, v in sorted(out.items())}
    json.dump(res, open(os.path.join(ROOT, 'bot', 'birthdays.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(res), 'dates')


if __name__ == '__main__':
    main(*sys.argv[1:3])
