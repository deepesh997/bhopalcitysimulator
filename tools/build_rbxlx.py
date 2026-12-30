"""Generate a standalone Roblox XML Place file (.rbxlx) from src/ for instant local play."""

import pathlib
import sys
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
OUT = ROOT / "BhopalCitySimulator_Slice1.rbxlx"

_ref_counter = 0


def next_ref() -> str:
    global _ref_counter
    _ref_counter += 1
    return f"RBX{_ref_counter:06d}"


def add_item(parent: ET.Element, class_name: str, name: str) -> ET.Element:
    item = ET.SubElement(parent, "Item", {"class": class_name, "referent": next_ref()})
    props = ET.SubElement(item, "Properties")
    n = ET.SubElement(props, "string", {"name": "Name"})
    n.text = name
    return item


def add_script(parent: ET.Element, path: pathlib.Path) -> ET.Element:
    fname = path.name
    if fname.endswith(".server.luau"):
        class_name = "Script"
        name = fname[: -len(".server.luau")]
    elif fname.endswith(".client.luau"):
        class_name = "LocalScript"
        name = fname[: -len(".client.luau")]
    elif fname.endswith(".luau"):
        class_name = "ModuleScript"
        name = fname[: -len(".luau")]
    else:
        raise ValueError(f"Unsupported script file: {path}")

    item = add_item(parent, class_name, name)
    props = item.find("Properties")
    assert props is not None
    src_el = ET.SubElement(props, "ProtectedString", {"name": "Source"})
    src_el.text = path.read_text(encoding="utf-8")
    return item


def add_folder_tree(parent: ET.Element, dir_path: pathlib.Path, folder_name: str) -> ET.Element:
    folder = add_item(parent, "Folder", folder_name)
    for entry in sorted(dir_path.iterdir()):
        if entry.is_dir():
            add_folder_tree(folder, entry, entry.name)
        elif entry.suffix == ".luau":
            add_script(folder, entry)
    return folder


def main() -> int:
    roblox = ET.Element("roblox", {"version": "4"})

    # Workspace (with StreamingEnabled + Gravity)
    ws = add_item(roblox, "Workspace", "Workspace")
    ws_props = ws.find("Properties")
    assert ws_props is not None
    se = ET.SubElement(ws_props, "bool", {"name": "StreamingEnabled"})
    se.text = "true"
    smin = ET.SubElement(ws_props, "int", {"name": "StreamingMinRadius"})
    smin.text = "128"
    stgt = ET.SubElement(ws_props, "int", {"name": "StreamingTargetRadius"})
    stgt.text = "512"
    grav = ET.SubElement(ws_props, "float", {"name": "Gravity"})
    grav.text = "196.2"

    # Lighting (warm late-afternoon Bhopal lakefront)
    lighting = add_item(roblox, "Lighting", "Lighting")
    l_props = lighting.find("Properties")
    assert l_props is not None
    ct = ET.SubElement(l_props, "float", {"name": "ClockTime"})
    ct.text = "17.2"
    br = ET.SubElement(l_props, "float", {"name": "Brightness"})
    br.text = "2.2"
    for cname, rgb in [
        ("Ambient", (0.32, 0.29, 0.26)),
        ("OutdoorAmbient", (0.46, 0.41, 0.36)),
    ]:
        col = ET.SubElement(l_props, "Color3", {"name": cname})
        for axis, val in zip(("R", "G", "B"), rgb):
            el = ET.SubElement(col, axis)
            el.text = str(val)

    # ReplicatedStorage.Shared
    rep = add_item(roblox, "ReplicatedStorage", "ReplicatedStorage")
    add_folder_tree(rep, SRC / "shared", "Shared")

    # ServerScriptService.Server
    sss = add_item(roblox, "ServerScriptService", "ServerScriptService")
    add_folder_tree(sss, SRC / "server", "Server")

    # StarterPlayer.StarterPlayerScripts.Client
    sp = add_item(roblox, "StarterPlayer", "StarterPlayer")
    sps = add_item(sp, "StarterPlayerScripts", "StarterPlayerScripts")
    add_folder_tree(sps, SRC / "client", "Client")

    tree = ET.ElementTree(roblox)
    ET.indent(tree, space="  ")
    tree.write(OUT, encoding="utf-8", xml_declaration=False)

    # Re-parse to confirm valid XML and count scripts
    parsed = ET.parse(OUT).getroot()
    scripts = parsed.findall(".//Item[@class='Script']")
    local_scripts = parsed.findall(".//Item[@class='LocalScript']")
    modules = parsed.findall(".//Item[@class='ModuleScript']")
    size_kb = OUT.stat().st_size / 1024
    print(f"Generated: {OUT.name} ({size_kb:.1f} KB)")
    print(f"Scripts: {len(scripts)} | LocalScripts: {len(local_scripts)} | ModuleScripts: {len(modules)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
