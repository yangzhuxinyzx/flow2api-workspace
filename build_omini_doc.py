from pathlib import Path
from datetime import date

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


OUT = Path(r"C:\Users\29350\Documents\中转站\ZXYBridge-omini视频模型接入教程.docx")


BLUE = RGBColor(46, 116, 181)
DARK_BLUE = RGBColor(31, 77, 120)
NAVY = RGBColor(11, 37, 69)
MUTED = RGBColor(90, 99, 110)
LIGHT_BLUE = "E8EEF5"
LIGHT_GRAY = "F4F6F9"
BORDER = "CBD5E1"
WHITE = "FFFFFF"
CODE_FILL = "F6F8FA"
WARN_FILL = "FFF8E8"


def set_font(run, name="Microsoft YaHei", size=None, color=None, bold=None, italic=None):
    run.font.name = name
    run._element.rPr.rFonts.set(qn("w:ascii"), name)
    run._element.rPr.rFonts.set(qn("w:hAnsi"), name)
    run._element.rPr.rFonts.set(qn("w:eastAsia"), name)
    if size is not None:
        run.font.size = Pt(size)
    if color is not None:
        run.font.color.rgb = color
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_cell_margins(cell, top=80, start=120, bottom=80, end=120):
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for m, v in [("top", top), ("start", start), ("bottom", bottom), ("end", end)]:
        node = tc_mar.find(qn(f"w:{m}"))
        if node is None:
            node = OxmlElement(f"w:{m}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(v))
        node.set(qn("w:type"), "dxa")


def set_cell_width(cell, dxa):
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_w = tc_pr.find(qn("w:tcW"))
    if tc_w is None:
        tc_w = OxmlElement("w:tcW")
        tc_pr.append(tc_w)
    tc_w.set(qn("w:w"), str(dxa))
    tc_w.set(qn("w:type"), "dxa")


def set_table_geometry(table, widths):
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    tbl = table._tbl
    tbl_pr = tbl.tblPr
    tbl_w = tbl_pr.find(qn("w:tblW"))
    if tbl_w is None:
        tbl_w = OxmlElement("w:tblW")
        tbl_pr.append(tbl_w)
    tbl_w.set(qn("w:w"), str(sum(widths)))
    tbl_w.set(qn("w:type"), "dxa")
    tbl_ind = tbl_pr.find(qn("w:tblInd"))
    if tbl_ind is None:
        tbl_ind = OxmlElement("w:tblInd")
        tbl_pr.append(tbl_ind)
    tbl_ind.set(qn("w:w"), "120")
    tbl_ind.set(qn("w:type"), "dxa")
    grid = tbl.tblGrid
    for child in list(grid):
        grid.remove(child)
    for width in widths:
        col = OxmlElement("w:gridCol")
        col.set(qn("w:w"), str(width))
        grid.append(col)
    for row in table.rows:
        for idx, cell in enumerate(row.cells):
            set_cell_width(cell, widths[idx])
            set_cell_margins(cell)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER


def set_table_borders(table, color=BORDER):
    tbl_pr = table._tbl.tblPr
    borders = tbl_pr.first_child_found_in("w:tblBorders")
    if borders is None:
        borders = OxmlElement("w:tblBorders")
        tbl_pr.append(borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        tag = f"w:{edge}"
        element = borders.find(qn(tag))
        if element is None:
            element = OxmlElement(tag)
            borders.append(element)
        element.set(qn("w:val"), "single")
        element.set(qn("w:sz"), "6")
        element.set(qn("w:space"), "0")
        element.set(qn("w:color"), color)


def paragraph_border_bottom(paragraph, color="D7DBE2", size="8"):
    p_pr = paragraph._p.get_or_add_pPr()
    p_bdr = p_pr.find(qn("w:pBdr"))
    if p_bdr is None:
        p_bdr = OxmlElement("w:pBdr")
        p_pr.append(p_bdr)
    bottom = p_bdr.find(qn("w:bottom"))
    if bottom is None:
        bottom = OxmlElement("w:bottom")
        p_bdr.append(bottom)
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), size)
    bottom.set(qn("w:space"), "6")
    bottom.set(qn("w:color"), color)


def add_para(doc, text="", style=None, size=11, color=None, bold=False, italic=False,
             before=0, after=6, align=None, font="Microsoft YaHei"):
    p = doc.add_paragraph(style=style)
    p.paragraph_format.space_before = Pt(before)
    p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.line_spacing = 1.25
    if align is not None:
        p.alignment = align
    if text:
        r = p.add_run(text)
        set_font(r, font, size=size, color=color, bold=bold, italic=italic)
    return p


def add_heading(doc, text, level=1):
    p = doc.add_paragraph(style=f"Heading {level}")
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    if level == 1:
        set_font(r, size=16, color=BLUE, bold=True)
    elif level == 2:
        set_font(r, size=13, color=BLUE, bold=True)
    else:
        set_font(r, size=12, color=DARK_BLUE, bold=True)
    return p


def add_bullet(doc, text):
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.line_spacing = 1.25
    r = p.add_run(text)
    set_font(r, size=10.5)
    return p


def add_number(doc, text):
    p = doc.add_paragraph(style="List Number")
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.line_spacing = 1.25
    r = p.add_run(text)
    set_font(r, size=10.5)
    return p


def add_callout(doc, label, text, fill=LIGHT_GRAY):
    table = doc.add_table(rows=1, cols=1)
    set_table_geometry(table, [9360])
    set_table_borders(table, color="D9E2EC")
    cell = table.cell(0, 0)
    set_cell_shading(cell, fill)
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(label)
    set_font(r, size=10.5, color=NAVY, bold=True)
    p.add_run("\n")
    r2 = p.add_run(text)
    set_font(r2, size=10.5, color=RGBColor(35, 42, 50))
    add_para(doc, "", after=4)


def add_table(doc, headers, rows, widths):
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    set_table_geometry(table, widths)
    set_table_borders(table)
    for i, head in enumerate(headers):
        cell = table.cell(0, i)
        set_cell_shading(cell, LIGHT_BLUE)
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(head)
        set_font(r, size=9.5, color=NAVY, bold=True)
    for row in rows:
        cells = table.add_row().cells
        for i, value in enumerate(row):
            cell = cells[i]
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.15
            r = p.add_run(str(value))
            set_font(r, size=9.2, color=RGBColor(30, 41, 59))
    set_table_geometry(table, widths)
    add_para(doc, "", after=6)
    return table


def add_code_block(doc, code):
    table = doc.add_table(rows=1, cols=1)
    set_table_geometry(table, [9360])
    set_table_borders(table, color="D8DEE9")
    cell = table.cell(0, 0)
    set_cell_shading(cell, CODE_FILL)
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.05
    for idx, line in enumerate(code.strip("\n").split("\n")):
        if idx:
            p.add_run().add_break()
        r = p.add_run(line)
        set_font(r, name="Consolas", size=8.2, color=RGBColor(22, 27, 34))
    add_para(doc, "", after=6)


def configure_styles(doc):
    section = doc.sections[0]
    section.page_width = Inches(8.5)
    section.page_height = Inches(11)
    section.top_margin = Inches(1)
    section.bottom_margin = Inches(1)
    section.left_margin = Inches(1)
    section.right_margin = Inches(1)
    section.header_distance = Inches(0.492)
    section.footer_distance = Inches(0.492)

    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = "Microsoft YaHei"
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
    normal.font.size = Pt(11)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.25

    for level, size, color, before, after in [
        (1, 16, BLUE, 18, 10),
        (2, 13, BLUE, 14, 7),
        (3, 12, DARK_BLUE, 10, 5),
    ]:
        style = styles[f"Heading {level}"]
        style.font.name = "Microsoft YaHei"
        style._element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
        style.font.size = Pt(size)
        style.font.bold = True
        style.font.color.rgb = color
        style.paragraph_format.space_before = Pt(before)
        style.paragraph_format.space_after = Pt(after)
        style.paragraph_format.line_spacing = 1.25

    for list_style in ["List Bullet", "List Number"]:
        style = styles[list_style]
        style.font.name = "Microsoft YaHei"
        style._element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
        style.font.size = Pt(10.5)
        style.paragraph_format.space_after = Pt(4)
        style.paragraph_format.line_spacing = 1.25


def add_header_footer(doc):
    section = doc.sections[0]
    header = section.header
    hp = header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    hp.paragraph_format.space_after = Pt(0)
    r = hp.add_run("ZXYBridge omini 视频模型接入教程")
    set_font(r, size=9, color=MUTED)

    footer = section.footer
    fp = footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fp.paragraph_format.space_after = Pt(0)
    r = fp.add_run("https://api.zxybridge.com")
    set_font(r, size=9, color=MUTED)


def build_doc():
    doc = Document()
    configure_styles(doc)
    add_header_footer(doc)

    add_para(doc, "ZXYBridge", size=12, color=MUTED, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=8)
    add_para(doc, "omini 视频模型接入教程", size=27, color=NAVY, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, after=6)
    add_para(
        doc,
        "参考图生视频 / 首尾帧生视频 / OpenAI 兼容调用",
        size=14,
        color=DARK_BLUE,
        align=WD_ALIGN_PARAGRAPH.CENTER,
        after=22,
    )
    rule = add_para(doc, "", after=14)
    paragraph_border_bottom(rule, color="BFD4EA")
    add_callout(
        doc,
        "一句话说明",
        "本教程说明如何通过 ZXYBridge 的 OpenAI 兼容接口调用 omini 视频模型。普通 omini 支持文字和参考图生视频；首尾帧模型用于指定第一张图为开头、第二张图为结尾的视频过渡。",
        fill="F7FBFF",
    )
    add_table(
        doc,
        ["项目", "配置"],
        [
            ["接口地址", "https://api.zxybridge.com/v1/chat/completions"],
            ["调用格式", "OpenAI Chat Completions 兼容格式"],
            ["Token 分组", "Gemini-omini视频生成"],
            ["计费方式", "按次计费，0.35 元 / 次"],
            ["返回形式", "流式文本中返回 <video src='...'> 标签，取 src 即视频地址"],
            ["更新时间", "2026-07-02"],
        ],
        [2000, 7360],
    )

    doc.add_page_break()

    add_heading(doc, "1. 快速接入总览", 1)
    add_table(
        doc,
        ["步骤", "操作", "说明"],
        [
            ["1", "创建 API Key", "在控制台创建 Token，并确保分组选择 Gemini-omini视频生成。"],
            ["2", "选择模型", "普通参考图用 gemini-omini-video；首尾帧用 start-end 模型。"],
            ["3", "传入提示词和图片", "图片使用 image_url 数组，可传公网 URL 或 base64 data URL。"],
            ["4", "读取返回结果", "流式返回中解析 <video src='...'> 的 src 链接。"],
            ["5", "保存视频", "Google 临时视频地址可能过期，业务侧建议及时下载或转存。"],
        ],
        [900, 2100, 6360],
    )

    add_heading(doc, "2. 可用模型和计费", 1)
    add_table(
        doc,
        ["对外模型名", "用途", "图片要求", "计费"],
        [
            ["gemini-omini-video", "文字生视频、参考图生视频", "0 到 3 张参考图", "0.35 元 / 次"],
            ["gemini-omini-video-start-end", "横版首尾帧生视频", "必须 2 张图：首帧、尾帧", "0.35 元 / 次"],
            ["gemini-omini-video-start-end-portrait", "竖版首尾帧生视频", "必须 2 张图：首帧、尾帧", "0.35 元 / 次"],
        ],
        [3100, 2500, 2400, 1360],
    )
    add_callout(
        doc,
        "计费规则",
        "omini 视频模型按生成次数计费，不按 token 计费。一次成功提交并生成视频，按对应模型价格扣费。",
        fill=LIGHT_GRAY,
    )

    add_heading(doc, "3. 模型选择建议", 1)
    add_bullet(doc, "只输入文字生成视频：使用 gemini-omini-video。")
    add_bullet(doc, "给 1 到 3 张参考图，希望模型参考人物、产品或风格：使用 gemini-omini-video。")
    add_bullet(doc, "必须指定视频开头和结尾画面：使用 gemini-omini-video-start-end。")
    add_bullet(doc, "需要竖屏首尾帧视频：使用 gemini-omini-video-start-end-portrait。")
    add_bullet(doc, "首尾帧图片顺序固定：第 1 张图是首帧，第 2 张图是尾帧。")

    add_heading(doc, "4. 请求格式约定", 1)
    add_table(
        doc,
        ["字段", "类型", "说明"],
        [
            ["model", "string", "模型名，例如 gemini-omini-video-start-end。"],
            ["stream", "boolean", "建议设为 true，可实时看到生成进度。"],
            ["messages", "array", "OpenAI 兼容消息数组。"],
            ["content", "string 或 array", "纯文本可直接传 string；带图片时传 text + image_url 数组。"],
            ["image_url.url", "string", "公网图片 URL 或 data:image/png;base64,... 格式。"],
        ],
        [1800, 1700, 5860],
    )

    add_heading(doc, "5. 文字生成视频", 1)
    add_para(doc, "文字生成视频使用普通 omini 模型，不需要传图片。", after=6)
    add_code_block(
        doc,
        r"""
curl https://api.zxybridge.com/v1/chat/completions \
  -H "Authorization: Bearer sk-你的APIKEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gemini-omini-video",
    "stream": true,
    "messages": [
      {
        "role": "user",
        "content": "一个大学校园夜晚的AI科技感短视频，镜头缓慢推进，霓虹灯光，画面干净，无字幕无水印"
      }
    ]
  }'
""",
    )

    add_heading(doc, "6. 参考图生成视频", 1)
    add_para(doc, "参考图生视频同样使用 gemini-omini-video。支持 1 到 3 张参考图，适合让产品图、人物图、海报图动起来。", after=6)
    add_code_block(
        doc,
        r"""
curl https://api.zxybridge.com/v1/chat/completions \
  -H "Authorization: Bearer sk-你的APIKEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gemini-omini-video",
    "stream": true,
    "messages": [
      {
        "role": "user",
        "content": [
          {
            "type": "text",
            "text": "参考这张图生成一个4秒短视频，人物轻微转头，背景有柔和光影流动，无字幕无水印"
          },
          {
            "type": "image_url",
            "image_url": {
              "url": "https://example.com/reference.png"
            }
          }
        ]
      }
    ]
  }'
""",
    )
    add_heading(doc, "多图参考示例", 2)
    add_code_block(
        doc,
        r"""
{
  "model": "gemini-omini-video",
  "stream": true,
  "messages": [
    {
      "role": "user",
      "content": [
        {
          "type": "text",
          "text": "参考这些图片生成一个统一风格的视频，保留人物和产品特征，镜头缓慢移动"
        },
        {
          "type": "image_url",
          "image_url": {"url": "https://example.com/1.png"}
        },
        {
          "type": "image_url",
          "image_url": {"url": "https://example.com/2.png"}
        }
      ]
    }
  ]
}
""",
    )

    add_heading(doc, "7. 首尾帧生成视频", 1)
    add_callout(
        doc,
        "图片顺序",
        "首尾帧模型必须传 2 张图：第 1 张图作为视频首帧，第 2 张图作为视频尾帧。提示词负责描述中间如何运动和过渡。",
        fill=WARN_FILL,
    )
    add_table(
        doc,
        ["场景", "模型名"],
        [
            ["横版首尾帧", "gemini-omini-video-start-end"],
            ["竖版首尾帧", "gemini-omini-video-start-end-portrait"],
        ],
        [2600, 6760],
    )
    add_heading(doc, "横版首尾帧 curl 示例", 2)
    add_code_block(
        doc,
        r"""
curl https://api.zxybridge.com/v1/chat/completions \
  -H "Authorization: Bearer sk-你的APIKEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gemini-omini-video-start-end",
    "stream": true,
    "messages": [
      {
        "role": "user",
        "content": [
          {
            "type": "text",
            "text": "从第一张图自然过渡到第二张图，镜头平稳推进，光影逐渐变化，动作流畅，无字幕无水印"
          },
          {
            "type": "image_url",
            "image_url": {"url": "https://example.com/start.png"}
          },
          {
            "type": "image_url",
            "image_url": {"url": "https://example.com/end.png"}
          }
        ]
      }
    ]
  }'
""",
    )
    add_heading(doc, "竖版首尾帧", 2)
    add_para(doc, "竖版首尾帧的请求体结构完全一致，只需要把模型名换成：", after=4)
    add_code_block(
        doc,
        r"""
{
  "model": "gemini-omini-video-start-end-portrait"
}
""",
    )

    add_heading(doc, "8. 返回结果解析", 1)
    add_para(doc, "生成成功后，流式返回内容里会包含 HTML video 标签。业务侧取 src 即可播放或下载。", after=6)
    add_code_block(
        doc,
        r"""
<video src="https://flow-content.google/video/..." controls></video>
""",
    )
    add_bullet(doc, "如果 stream=true，需要逐行读取 SSE 流，直到收到 [DONE]。")
    add_bullet(doc, "视频链接通常是临时地址，建议生成后立即下载或转存到自己的对象存储。")
    add_bullet(doc, "生成延迟会随队列和上游状态波动，实测首尾帧约 75 秒返回。")

    doc.add_page_break()

    add_heading(doc, "9. Python 调用示例", 1)
    add_code_block(
        doc,
        r"""
import requests

url = "https://api.zxybridge.com/v1/chat/completions"

headers = {
    "Authorization": "Bearer sk-你的APIKEY",
    "Content-Type": "application/json",
}

payload = {
    "model": "gemini-omini-video-start-end",
    "stream": True,
    "messages": [
        {
            "role": "user",
            "content": [
                {
                    "type": "text",
                    "text": "从首帧自然过渡到尾帧，镜头缓慢推进，画面电影感，无字幕无水印"
                },
                {
                    "type": "image_url",
                    "image_url": {"url": "https://example.com/start.png"}
                },
                {
                    "type": "image_url",
                    "image_url": {"url": "https://example.com/end.png"}
                }
            ]
        }
    ]
}

resp = requests.post(url, headers=headers, json=payload, stream=True)

for line in resp.iter_lines(decode_unicode=True):
    if line:
        print(line)
""",
    )

    doc.add_page_break()

    add_heading(doc, "10. base64 图片传法", 1)
    add_para(doc, "如果图片不方便放公网 URL，可以用 data URL。注意不要省略 MIME 类型前缀。", after=6)
    add_code_block(
        doc,
        r"""
{
  "type": "image_url",
  "image_url": {
    "url": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA..."
  }
}
""",
    )

    add_heading(doc, "11. 常见问题", 1)
    add_table(
        doc,
        ["问题", "原因", "处理方式"],
        [
            ["看不到 omini 模型", "Token 分组不对", "创建 Token 时选择 Gemini-omini视频生成 分组。"],
            ["首尾帧效果不对", "图片顺序传反", "第 1 张图必须是首帧，第 2 张图必须是尾帧。"],
            ["参考图报错", "图片数量超限", "普通 omini 参考图最多 3 张。"],
            ["返回的是 video 标签", "接口按流式文本返回", "解析 HTML 中的 src 链接即可。"],
            ["链接过期", "上游视频地址是临时链接", "生成后及时下载或转存。"],
            ["计费疑问", "视频模型按次计费", "三种 omini 模型均为 0.35 元 / 次。"],
        ],
        [2100, 2600, 4660],
    )

    doc.add_page_break()

    add_heading(doc, "12. 推荐提示词写法", 1)
    add_bullet(doc, "明确运动：镜头缓慢推进、轻微转头、光影流动、自然过渡。")
    add_bullet(doc, "明确限制：无字幕、无水印、不要出现文字、保持主体一致。")
    add_bullet(doc, "首尾帧场景：描述从首帧到尾帧中间发生的动作，而不是重新描述两张图。")
    add_bullet(doc, "商品场景：强调保留产品外观、材质、Logo、颜色，不要改变主体结构。")

    add_callout(
        doc,
        "最短可用模板",
        "从第一张图自然过渡到第二张图，主体保持一致，镜头平稳推进，光影柔和变化，动作流畅，无字幕无水印。",
        fill="F7FBFF",
    )

    OUT.parent.mkdir(parents=True, exist_ok=True)
    doc.save(OUT)


if __name__ == "__main__":
    build_doc()
    print(OUT)
