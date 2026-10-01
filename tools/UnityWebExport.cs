using System;
using System.IO;
using System.Collections.Generic;
using UnityEngine;
using UnityEditor;
using EasyUniversity.Biology;

public static class UnityWebExport
{
    [Serializable] public class Slice { public int offset,count; }
    [Serializable] public class Geometry { public string name; public Slice vertices,normals,uv,indices; public List<Slice> morphs=new List<Slice>(); }
    [Serializable] public class MaterialInfo
    {
        public string name,shader,detailTexture,normalTexture;
        public float[] color,emission,rimColor;
        public float opacity,detailScale,bumpStrength,smoothness,rimStrength,normalStrength,intensity;
    }
    [Serializable] public class Node {public string name;public int parent,mesh=-1,material=-1;public float[] position,rotation,scale;}
    [Serializable] public class Frame {public float time;public float[] position,rotation,scale,weights;}
    [Serializable] public class Document {public List<Geometry> meshes=new List<Geometry>();public List<MaterialInfo> materials=new List<MaterialInfo>();public List<Node> nodes=new List<Node>();public List<Frame> frames=new List<Frame>();}
    static float[] V(Vector3 v){return new[]{-v.x,v.y,v.z};}
    static float[] Q(Quaternion q){return new[]{q.x,-q.y,-q.z,q.w};}
    static float F(Material m,string property,float fallback){return m.HasProperty(property)?m.GetFloat(property):fallback;}
    static float[] C(Material m,string property,Color fallback){Color c=m.HasProperty(property)?m.GetColor(property):fallback;return new[]{c.r,c.g,c.b};}
    static string CopyTexture(Material m,string property,string directory)
    {
        if(!m.HasProperty(property))return null;var texture=m.GetTexture(property);if(!texture)return null;
        string asset=AssetDatabase.GetAssetPath(texture);if(string.IsNullOrEmpty(asset)||!asset.EndsWith(".png",StringComparison.OrdinalIgnoreCase))return null;
        string name=Path.GetFileName(asset),folder=Path.Combine(directory,"textures"),target=Path.Combine(folder,name);
        Directory.CreateDirectory(folder);if(!File.Exists(target))File.Copy(Path.GetFullPath(asset),target);
        return "textures/"+name;
    }
    static Slice Floats(BinaryWriter w,float[] a){var s=new Slice{offset=(int)w.BaseStream.Position,count=a.Length};foreach(var v in a)w.Write(v);return s;}
    static Slice Vectors(BinaryWriter w,Vector3[] a){var f=new float[a.Length*3];for(int i=0;i<a.Length;i++){f[i*3]=-a[i].x;f[i*3+1]=a[i].y;f[i*3+2]=a[i].z;}return Floats(w,f);}
    public static string ExportBiology(string directory)
    {
        Directory.CreateDirectory(directory);
        var c=UnityEngine.Object.FindFirstObjectByType<MitosisCell>();if(!c)throw new Exception("Open biology in Play mode first");
        float original=c.progress;var trs=c.visual.GetComponentsInChildren<Transform>(true);var d=new Document();
        var ids=new Dictionary<Transform,int>();var meshes=new Dictionary<int,int>();var mats=new Dictionary<int,int>();
        for(int i=0;i<trs.Length;i++)ids[trs[i]]=i;
        using(var w=new BinaryWriter(File.Open(Path.Combine(directory,"biology.bin"),FileMode.Create)))
        {
            foreach(var tr in trs)
            {
                var n=new Node{name=tr.name,parent=tr==c.visual?-1:ids[tr.parent],position=V(tr.localPosition),rotation=Q(tr.localRotation),scale=new[]{tr.localScale.x,tr.localScale.y,tr.localScale.z}};
                var mf=tr.GetComponent<MeshFilter>();var sk=tr.GetComponent<SkinnedMeshRenderer>();var mesh=mf?mf.sharedMesh:sk?sk.sharedMesh:null;var renderer=tr.GetComponent<Renderer>();
                if(mesh&&renderer)
                {
                    if(!meshes.TryGetValue(mesh.GetInstanceID(),out n.mesh))
                    {
                        n.mesh=d.meshes.Count;meshes[mesh.GetInstanceID()]=n.mesh;
                        var g=new Geometry{name=mesh.name,vertices=Vectors(w,mesh.vertices),normals=Vectors(w,mesh.normals)};
                        var uv=mesh.uv;var u=new float[uv.Length*2];for(int i=0;i<uv.Length;i++){u[2*i]=uv[i].x;u[2*i+1]=1-uv[i].y;}g.uv=Floats(w,u);
                        var triangles=mesh.triangles;g.indices=new Slice{offset=(int)w.BaseStream.Position,count=triangles.Length};for(int i=0;i<triangles.Length;i+=3){w.Write(triangles[i]);w.Write(triangles[i+2]);w.Write(triangles[i+1]);}
                        for(int i=0;i<mesh.blendShapeCount;i++){var v=new Vector3[mesh.vertexCount];mesh.GetBlendShapeFrameVertices(i,mesh.GetBlendShapeFrameCount(i)-1,v,null,null);g.morphs.Add(Vectors(w,v));}
                        d.meshes.Add(g);
                    }
                    var m=renderer.sharedMaterial;
                    if(m&&!mats.TryGetValue(m.GetInstanceID(),out n.material))
                    {
                        n.material=d.materials.Count;mats[m.GetInstanceID()]=n.material;
                        Color color=m.HasProperty("_BaseColor")?m.GetColor("_BaseColor"):m.HasProperty("_Color")?m.GetColor("_Color"):Color.white;
                        float opacity=m.HasProperty("_Opacity")?m.GetFloat("_Opacity"):color.a;
                        d.materials.Add(new MaterialInfo{name=m.name,shader=m.shader?m.shader.name:"",color=new[]{color.r,color.g,color.b,1f},opacity=opacity,
                            emission=C(m,"_EmissionColor",Color.black),rimColor=C(m,"_RimColor",Color.black),
                            detailTexture=CopyTexture(m,"_DetailTex",directory),normalTexture=CopyTexture(m,"_NormalMap",directory),
                            detailScale=F(m,"_DetailScale",1),bumpStrength=F(m,"_BumpStrength",0),smoothness=F(m,"_Smoothness",.45f),
                            rimStrength=F(m,"_RimStrength",0),normalStrength=F(m,"_NormalStrength",0),intensity=F(m,"_Intensity",1)});
                    }
                }
                d.nodes.Add(n);
            }
        }
        for(int frame=0;frame<=140;frame++)
        {
            float p=frame/20f;c.SetProgress(p);var f=new Frame{time=p*3,position=new float[trs.Length*3],rotation=new float[trs.Length*4],scale=new float[trs.Length*3],weights=new float[trs.Length]};int ni=0;
            foreach(var tr in trs)
            {
                Array.Copy(V(tr.localPosition),0,f.position,ni*3,3);Array.Copy(Q(tr.localRotation),0,f.rotation,ni*4,4);
                var r=tr.GetComponent<Renderer>();bool visible=tr.gameObject.activeSelf&&(!r||r.enabled);
                Array.Copy(visible?new[]{tr.localScale.x,tr.localScale.y,tr.localScale.z}:new[]{0f,0f,0f},0,f.scale,ni*3,3);
                var sk=tr.GetComponent<SkinnedMeshRenderer>();var weights=sk?new float[sk.sharedMesh.blendShapeCount]:new float[0];for(int i=0;i<weights.Length;i++)weights[i]=sk.GetBlendShapeWeight(i)/100f;f.weights[ni]=weights.Length>0?weights[0]:0;ni++;
            }
            d.frames.Add(f);
        }
        c.SetProgress(original);File.WriteAllText(Path.Combine(directory,"biology.json"),JsonUtility.ToJson(d));
        return "Exported "+d.meshes.Count+" meshes, "+d.nodes.Count+" nodes and "+d.frames.Count+" animation samples";
    }
}
