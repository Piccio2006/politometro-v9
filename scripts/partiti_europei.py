"""Crea js/europa.js dalle medie CHES 2024. Uso: python3 scripts/partiti_europei.py CHES_means.csv
Stessa formula dei partiti italiani. Difesa ed esteri resta non misurata."""
import csv, json, pathlib, sys
S = {'5': ('Spagna', {'PSOE': 'PSOE', 'PP': 'Partido Popular', 'Vox': 'Vox', 'Sumar': 'Sumar', 'Podemos': 'Podemos'}),
     '6': ('Francia', {'RN': 'Rassemblement National', 'RE': 'Renaissance', 'FI': 'La France Insoumise', 'PS': 'Parti Socialiste', 'LR': 'Les Républicains', 'LE/EELV': 'Les Écologistes'}),
     '3': ('Germania', {'CDU': 'CDU', 'SPD': 'SPD', 'AfD': 'AfD', 'Grunen': 'Grüne', 'DL': 'Die Linke', 'FDP': 'FDP', 'BSW': 'BSW'}),
     '11': ('Regno Unito', {'CONS': 'Conservative Party', 'LAB': 'Labour Party', 'LIBDEM': 'Liberal Democrats', 'REF UK': 'Reform UK', 'GPEW': 'Green Party'}),
     '10': ('Paesi Bassi', {'PVV': 'PVV', 'VVD': 'VVD', 'D66': 'D66'}), '26': ('Polonia', {'PiS': 'PiS', 'PO': 'Piattaforma Civica', 'Konfederacja': 'Konfederacja'}),
     '23': ('Ungheria', {'Fidesz-KDNP': 'Fidesz', 'Tisza': 'Tisza'}), '13': ('Austria', {'FPO': 'FPÖ'}), '16': ('Svezia', {'SAP': 'Socialdemocratici svedesi', 'SD': 'Democratici svedesi'}),
     '12': ('Portogallo', {'Chega': 'Chega', 'IL': 'Iniciativa Liberal'}), '4': ('Grecia', {'SYRIZA': 'Syriza', 'KKE': 'KKE', 'ND': 'Nuova Democrazia'}), '2': ('Danimarca', {'S': 'Socialdemocratici danesi'})}
A = [['lrecon', 'redistribution', 'spendvtax', 'deregulation'], ['galtan', 'womens_rights', 'lgbtq_rights', 'samesex_marriage', 'religious_principles'], ['civlib_laworder', 'executive_power'], ['immigrate_policy', 'multiculturalism', 'ethnic_minorities'], ['eu_position'], ['climate_change', 'environment'], [], ['people_v_elite', 'anti_elite_salience']]
rows = {(r['country'], r['party']): r for r in csv.DictReader(open(sys.argv[1]))}
def val(r, cols):
    v = [float(r[c]) for c in cols if r[c] not in ('', '.')]
    if not v: return None
    m = sum(v) / len(v); return round((4 - m) / 1.5 if cols == ['eu_position'] else (m - 5) / 2.5, 2)
out = [{'tipo': 'estero', 'name': n, 'gruppo': g, 'pos': [val(rows[c, k], a) for a in A], 'info': 'Media dei giudizi dei politologi, CHES 2024.', 'quando': ''} for c, (g, d) in S.items() for k, n in d.items()]
if __name__ == '__main__':
    it = {k: [val(rows['8', k], a) for a in A] for k in ('FDI', 'PD', 'Lega', 'FI', 'MS5', 'A', '+E')}
    for k, v in it.items(): print(k, v)
    (pathlib.Path(__file__).resolve().parent.parent / 'js/europa.js').write_text('/** Generato da scripts/partiti_europei.py. Fonte: Chapel Hill Expert Survey 2024. */\nexport const EUROPEI = [\n' + ''.join('  ' + json.dumps(o, ensure_ascii=False) + ',\n' for o in out) + '];\n')
