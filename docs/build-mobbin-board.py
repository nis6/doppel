from base64 import b64encode
from html import escape
import json
from pathlib import Path

HOME = Path.home()
REFS = HOME / 'mobbin-refs'
GROUPS = (
    ('brief', 'Brief input', 'Use one generous storyline field, one obvious next action, and optional inspiration that does not compete with either.', (
        (3, 'A focused prompt', 'The response area makes a long prompt easy to review before submission. Keep the call to action attached to the field.'),
        (6, 'Guidance without friction', 'The warm open canvas makes the input the focal point. Borrow the short starter cues, not the chat UI.'),
        (5, 'Room for a real story', 'A multiline composer accommodates context. Keep our field on the first screen rather than making it a chat transcript.'),
    )),
    ('rank', 'Ranked shortlist', 'Keep rank, identity, platform, followers and fit score in the same reading order. The first row should explain itself.', (
        (10, 'Comparable at a glance', 'Aligned columns make browsing fast. Borrow that alignment without inheriting the complexity of a CRM.'),
        (13, 'Dense but scannable', 'Repeat the identity and supporting facts in predictable places. Replace sales metadata with fit rationale and evidence.'),
        (12, 'An editorial alternative', 'Image and title pair naturally in a story list. Adapt that rhythm for creator and proof rather than defaulting to a dashboard grid.'),
    )),
    ('score', 'Explainable score', 'Show five named components on a shared scale with their actual weights. Explicitly mark when style fit is unavailable and weights are renormalized.', (
        (17, 'Line up the numbers', 'Stable labels and a shared baseline make relative bar lengths readable. Add values in text so color is never the only cue.'),
        (16, 'One measure per row', 'The hiring funnel makes values easy to compare in a small space. Use this alignment, not funnel semantics, for the breakdown.'),
        (15, 'Keep labels with bars', 'Labels sit close to the bars. Use brief criterion names and show weights beside them, not in a remote legend.'),
    )),
    ('proof', 'Proof video thumbnails', 'Use real thumbnails and put views and publication date beside each clip. Favor clips users can identify over decorative imagery.', (
        (26, 'Keep the vertical crop', 'Portrait clips feel native to short-form content. Use a consistent aspect ratio and preserve the most useful part of the image.'),
        (25, 'Give captions their own space', 'Separating thumbnail and text keeps both readable. Put views and dates below, where they remain legible over any clip.'),
        (19, 'Let evidence carry the color', 'Savee lets the media set the visual tone. Use a smaller, consistent strip rather than importing the masonry layout.'),
    )),
    ('visual', 'Type, color and density', 'Let hierarchy do most of the work. Pick one dominant emphasis and use a single accent for actions and score highlights.', (
        (8, 'Quiet, light canvas', 'Typeform uses pale surfaces and a small set of accents to keep form text and actions legible.'),
        (28, 'A restrained workspace', 'Muted borders and consistent alignment give a dense interface structure without filling it with visual noise.'),
        (27, 'Dark, with image-led accents', 'Cosmos uses dark negative space and small text to make each image feel significant. Borrow the restraint, not the overlapping cards.'),
    )),
)


def render_ref(source, title, note):
    app = escape(source['app'])
    link = escape(source['link'], quote=True)
    data = b64encode((REFS / source['file']).read_bytes()).decode('ascii')
    return f'''<figure class="ref" id="ref-{source['id']}">
<a class="thumb" href="{link}" aria-label="View {app} screen on Mobbin"><img alt="{app} interface screenshot" loading="lazy" src="data:image/webp;base64,{data}"></a>
<figcaption><small><a href="{link}">{app} · Mobbin ↗</a></small><h3>{escape(title)}</h3><p>{escape(note)}</p></figcaption>
</figure>'''


def render_group(number, group, sources):
    slug, title, takeaway, references = group
    cards = '\n'.join(render_ref(sources[i], name, note) for i, name, note in references)
    return f'''<section class="section" id="{slug}">
<div class="heading"><div><span class="eyebrow">Pattern study / {number:02}</span><h2>{escape(title)}</h2></div><p>{escape(takeaway)}</p></div>
<div class="grid refs">{cards}</div>
</section>'''


if __name__ == '__main__':
    sources = {ref['id']: ref for ref in json.loads((REFS / 'sources.json').read_text())}
    sections = '\n'.join(render_group(num, group, sources) for num, group in enumerate(GROUPS, 1))
    template = Path(__file__).with_name('mobbin-board.html').read_text()
    output = HOME / 'creator-scout-moodboard.html'
    output.write_text(template.replace('<!-- REFERENCE_SECTIONS -->', sections))
    print(f'{output}: {sum(len(group[3]) for group in GROUPS)} embedded screens, {output.stat().st_size:,} bytes')
