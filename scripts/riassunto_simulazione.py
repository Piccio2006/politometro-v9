import json,sys,math
P=sys.argv[1].rstrip('/')+'/'
res={}
for w in('incerto','ostile'):
    d=[x for i in range(1,5) for x in json.load(open(f'{P}sim_{w}_{i}.json'))];n=len(d);res[w]={'persone':n}
    for k,nm in(('a','9.0'),('b','9.1')):
        rs=[]
        for i in range(8):
            t=[x['th'][i] for x in d];m=[x[k]['m'][i] for x in d];a=sum(t)/n;b=sum(m)/n
            rs.append(sum((u-a)*(v-b) for u,v in zip(t,m))/math.sqrt(sum((u-a)**2 for u in t)*sum((v-b)**2 for v in m)))
        cov={c:sum(abs(x['th'][i]-x[k]['m'][i])<z*x[k]['s'][i] for x in d for i in range(8))/n/8 for c,z in((50,.6745),(80,1.2816),(95,1.96))}
        ll=[-math.log(max(1e-9,x[k]['pv'])) for x in d];L=sum(ll)/n
        b={}
        for x in d:b.setdefault(min(9,int(x[k]['top']*10)),[]).append(x[k])
        ece=sum(abs(sum(q['top']-q['ok'] for q in v)) for v in b.values())/n
        res[w][nm]=dict(r=round(sum(rs)/8,3),r_min=round(min(rs),3),cop={c:round(v,3) for c,v in cov.items()},logloss=round(L,3),brier=round(sum(x[k]['br'] for x in d)/n,3),primo=round(sum(x[k]['ok'] for x in d)/n,3),primi3=round(sum(x[k]['ok3'] for x in d)/n,3),detto=round(sum(x[k]['top'] for x in d)/n,3),ece=round(ece,3));res[w].setdefault('_l',{})[nm]=ll
    q=res[w].pop('_l');df=[u-v for u,v in zip(q['9.1'],q['9.0'])];m=sum(df)/n;s=math.sqrt(sum((x-m)**2 for x in df)/(n-1)/n);res[w]['diff_logloss_ic95']=[round(m,3),round(m-1.96*s,3),round(m+1.96*s,3)]
    st={}
    for x in d:st.setdefault('<60' if x['first']<.6 else '60-90' if x['first']<.9 else '>90',[]).append(x['ok'])
    res[w]['stabilita']={k:[len(v),round(sum(v)/len(v),3)] for k,v in st.items()}
res['numerico']=json.load(open(P+'num.json'));json.dump(res,open('docs/simulazione-9.1.json','w'),indent=1);print(json.dumps(res,indent=0))
