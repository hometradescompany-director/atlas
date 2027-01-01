"""Hermes: local, non-executing cloud reference projection."""
import hashlib, json, shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parent
PROVIDERS={'cloudflare':('cf','cloudflare','wrangler','cloudflared'),'gcp':('gcloud',),'azure':('az',),'aws':('aws',)}
def digest(card):
    return hashlib.sha256(json.dumps(card,sort_keys=True).encode()).hexdigest()
def cards_for(cards,provider):
    return [c for c in cards.values() if c.get('provider') and (provider=='all' or c['provider']==provider)]
def main(args,cards,record):
    selected=cards_for(cards,getattr(args,'provider','all'))
    if args.action=='map':
        print(json.dumps({'authority':'local documentation map; no cloud account queried','providers':{p:{'tools':{t:bool(shutil.which(t)) for t in ts},'artifacts':[{'id':c['id'],'capability':c['capability'],'scope':c['scope']} for c in selected if c['provider']==p]} for p,ts in PROVIDERS.items() if args.provider in ('all',p)}},indent=2))
    elif args.action=='plan':
        card=cards.get(args.artifact,{})
        if card.get('execution')!='plan-only':
            print('Select a Hermes artifact ID.');return 2
        print(json.dumps({'artifact':card['id'],'argv':card['argv'],'scope':card['scope'],'tool_available':bool(shutil.which(card['tool'])),'status':'not executed','prerequisites':card['prerequisites'],'source':card['source'],'receipt':record(card['id'],'plan-only',artifact_hash=digest(card),remote_calls=0)},indent=2))
    elif args.action=='commission':
        folder=ROOT/'foundry-overlay/releases/hermes-cloud-navigation/0.3.0/atlas'
        try:
            release=json.loads((folder/'release.json').read_text())
            files=sorted(str(p.relative_to(folder/'skill')) for p in (folder/'skill').rglob('*') if p.is_file())
            h=hashlib.sha256()
            for name in files:
                h.update(name.encode());h.update(b'\0');h.update((folder/'skill'/name).read_bytes());h.update(b'\0')
            published=json.loads((folder/'skill/references/cloud-artifacts.json').read_text())
            expected={c['id']:digest(c) for c in selected}
            if files!=release['files'] or 'sha256:'+h.hexdigest()!=release['contentHash'] or {c['id']:digest(c) for c in published}!=expected or len(published)!=len(expected):
                raise ValueError('Foundry release or artifact digest mismatch')
            print(json.dumps({'status':'verified local Foundry release','content_hash':release['contentHash'],'artifact_count':len(expected),'education':'local reference projection; production core not verified','remote_calls':0,'receipt':record('hermes.commission','verified-local',content_hash=release['contentHash'],artifact_count=len(expected),remote_calls=0)},indent=2))
        except (OSError,ValueError,KeyError,TypeError) as e:
            print('Commission refused: '+str(e));return 2
    elif args.action=='study':
        card=cards.get(args.artifact,{})
        if card.get('execution')!='plan-only':
            print('Select a Hermes artifact ID.');return 2
        related=[c['id'] for c in selected if c['capability']==card['capability'] and c['id']!=card['id']]
        print(json.dumps({'artifact':card['id'],'principle':card['teach'],'command_reference':card['quick'],'scope':card['scope'],'boundary':card['boundary'],'prerequisites':card['prerequisites'],'practice':card['check'],'self_check':card['systems'] if args.reveal else 'Use --reveal to compare your answer.','related':related,'source':card['source'],'authority':'learning only'},indent=2))
    elif args.action=='termux':
        print(json.dumps({'status':'unavailable','reason':'Private device observation not included in public source.'},indent=2))
    elif args.action=='foundry':
        print(json.dumps({'schema':'atlas.hermes.foundry-candidate/v1','status':'local projection; not imported','references':[{'artifact_id':c['id'],'sha256':digest(c),'source':c['source'],'maintainer':c['upstream']['maintainer'],'topic':c['capability']} for c in selected]},indent=2))
    elif args.action=='education':
        print(json.dumps({'schema':'atlas.hermes.education-candidate/v1','status':'local projection; not imported','modules':[{'provider':p,'lessons':[{'artifact_id':c['id'],'sha256':digest(c),'lenses':['quick','teach','systems','agent'],'checkpoint':c['check'],'prerequisites':c['prerequisites']} for c in selected if c['provider']==p]} for p in PROVIDERS if args.provider in ('all',p)]},indent=2))
    return 0
def configure(parser):
    s=parser.add_subparsers(dest='action',required=True)
    for action in ('map','foundry','education'):
        a=s.add_parser(action);a.add_argument('provider',nargs='?',choices=('all',*PROVIDERS),default='all')
    a=s.add_parser('plan');a.add_argument('artifact')
    s.add_parser('commission');s.add_parser('termux')
    a=s.add_parser('study');a.add_argument('artifact');a.add_argument('--reveal',action='store_true')
