from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import json
from pathlib import Path
from urllib.request import Request, urlopen

from bs4 import BeautifulSoup
from PIL import Image, ImageDraw

ROOT = Path.home() / 'mobbin-refs'
MOBBIN = 'https://mobbin.com'
QUERIES = {
    'text-field': {'v0': 2, 'Krea AI': 2, 'Microsoft Copilot': 1, 'Jasper': 1},
    'design-form': {'Mailchimp': 1, 'Typeform': 1},
    'table': {'Attio': 2, 'Braintrust': 3, 'Dovetail': 1},
    'stacked-list': {'Apollo': 1, 'Fey': 1, 'The New Yorker': 1},
    'horizontal-bar-chart': {'Juicebox': 2, 'Workable': 2, 'Steep': 1, '15Five': 1},
    'gallery': {'Savee': 1, 'Sora': 2, 'Runway': 2, 'MasterClass': 1},
    'grid-list': {'TikTok': 2, 'MasterClass': 1, 'HBO Max': 1},
    'card': {'Cosmos': 2, 'Linear': 2, 'Programa': 1},
}


def request(url):
    headers = {'User-Agent': 'Mozilla/5.0', 'Referer': MOBBIN + '/'}
    with urlopen(Request(url, headers=headers), timeout=14) as r:
        return r.read()


def shortlist(query):
    slug, apps = query
    url = f'{MOBBIN}/explore/web/ui-elements/{slug}'
    soup = BeautifulSoup(request(url), 'html.parser')
    counts = dict(apps)
    found = []
    for element in soup.select('a[href*="/explore/screens/"] img[alt]'):
        name, separator, _ = element['alt'].partition(' Web screen')
        if not separator or not counts.get(name):
            continue
        counts[name] -= 1
        screen = MOBBIN + element.find_parent('a')['href']
        found.append({'app': name, 'topic': slug, 'link': screen, 'source': url, 'image': element['src']})
    return found


def download(args):
    index, data = args
    try:
        downloaded = Image.open(BytesIO(request(data.pop('image'))))
        downloaded.thumbnail((1200, 950))
        target = ROOT / f'{index:02d}-{data["app"].lower().replace(" ", "-")}.webp'
        downloaded.convert('RGB').save(target, format='WEBP', quality=86)
        return {'id': index, 'file': target.name, **data}
    except Exception as error:
        print(f'{index}: {error}')
        return None


if __name__ == '__main__':
    with ThreadPoolExecutor(12) as pool:
        items = [x for group in pool.map(shortlist, QUERIES.items()) for x in group]
        all_refs = [x for x in pool.map(download, enumerate(items, 1)) if x is not None]
    ROOT.joinpath('sources.json').write_text(json.dumps(all_refs, indent=2))
    for start in range(0, len(all_refs), 16):
        subset = all_refs[start:start + 16]
        width, height = 302, 215
        sheet = Image.new('RGB', (width * 4, height * ((len(subset) + 3) // 4)), '#eee9de')
        draw = ImageDraw.Draw(sheet)
        for offset, item in enumerate(subset):
            x, y = (offset % 4) * width, (offset // 4) * height
            thumb = Image.open(ROOT / item['file'])
            thumb.thumbnail((width - 10, height - 25))
            sheet.paste(thumb, (x + 5, y + 21))
            draw.text((x + 5, y + 5), f'{item["id"]:02d} {item["app"]} / {item["topic"]}', fill='black')
        sheet.save(ROOT / f'contact-{start // 16 + 1}.jpg', quality=90)
    print(f'{len(all_refs)} Mobbin references downloaded')
