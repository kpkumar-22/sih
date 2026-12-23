import os, shutil

backup_dir = r"c:\Users\K P Kumar\OneDrive\Desktop\SIH\scratch\backup"
os.makedirs(backup_dir, exist_ok=True)
os.makedirs(os.path.join(backup_dir, "js"), exist_ok=True)
os.makedirs(os.path.join(backup_dir, "css"), exist_ok=True)

root_dir = r"c:\Users\K P Kumar\OneDrive\Desktop\SIH"

shutil.copy(os.path.join(root_dir, "index.html"), os.path.join(backup_dir, "index.html"))
shutil.copy(os.path.join(root_dir, "css", "styles.css"), os.path.join(backup_dir, "css", "styles.css"))

for js_file in os.listdir(os.path.join(root_dir, "js")):
    src = os.path.join(root_dir, "js", js_file)
    dst = os.path.join(backup_dir, "js", js_file)
    if os.path.isfile(src):
        shutil.copy(src, dst)

print("PHASE 1 COMPLETE: Project backup successfully created in scratch/backup/")
