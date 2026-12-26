import pathlib, subprocess, json, concurrent.futures, hashlib
root=pathlib.Path(__file__).parent
models=json.loads((root/'models.json').read_text())
def fetch(pair):
    model,name=pair
    dest=root/'weights'/model/name
    dest.parent.mkdir(parents=True,exist_ok=True)
    if not dest.exists():
        temp=dest.with_suffix('.part')
        url=f"https://huggingface.co/Xenova/{model}/resolve/{models[model]['rev']}/{name}"
        subprocess.run(['curl','-fLsS','--retry','3','--max-time','300',url,'-o',temp],check=True)
        temp.replace(dest)
    sha=hashlib.sha256(dest.read_bytes()).hexdigest()
    print(model,name,dest.stat().st_size,sha,flush=True)
    if 'hashes' in models[model] and sha!=models[model]['hashes'][name]:raise ValueError(name)
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    list(pool.map(fetch,[(m,n) for m in models for n in models[m]['files']]))
