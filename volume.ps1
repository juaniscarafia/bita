if (-not ('BitaAudio' -as [type])) {
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class BitaEnumerator {}
[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IBitaEnumerator {
  void EnumAudioEndpoints(int flow, int mask, out IntPtr devices);
  void GetDefaultAudioEndpoint(int flow, int role, out IBitaDevice device);
}
[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IBitaDevice {
  void Activate(ref Guid iid, int context, IntPtr parameters, [MarshalAs(UnmanagedType.IUnknown)] out object result);
}
[ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IBitaVolume {
  void RegisterControlChangeNotify(IntPtr notify);
  void UnregisterControlChangeNotify(IntPtr notify);
  void GetChannelCount(out uint count);
  void SetMasterVolumeLevel(float level, ref Guid context);
  void SetMasterVolumeLevelScalar(float level, ref Guid context);
  void GetMasterVolumeLevel(out float level);
  void GetMasterVolumeLevelScalar(out float level);
  void SetChannelVolumeLevel(uint channel, float level, ref Guid context);
  void SetChannelVolumeLevelScalar(uint channel, float level, ref Guid context);
  void GetChannelVolumeLevel(uint channel, out float level);
  void GetChannelVolumeLevelScalar(uint channel, out float level);
  void SetMute([MarshalAs(UnmanagedType.Bool)] bool mute, ref Guid context);
  void GetMute([MarshalAs(UnmanagedType.Bool)] out bool mute);
}
public class BitaAudio {
  public static int Adjust(int delta) {
    IBitaEnumerator enumerator = null; IBitaDevice device = null; object endpoint = null;
    try {
      enumerator = (IBitaEnumerator)new BitaEnumerator();
      enumerator.GetDefaultAudioEndpoint(0, 1, out device);
      Guid iid = typeof(IBitaVolume).GUID;
      device.Activate(ref iid, 23, IntPtr.Zero, out endpoint);
      IBitaVolume volume = (IBitaVolume)endpoint;
      float level; volume.GetMasterVolumeLevelScalar(out level);
      float next = Math.Max(0, Math.Min(1, level + delta / 100f));
      if (delta != 0) { Guid context = Guid.Empty; volume.SetMasterVolumeLevelScalar(next, ref context); }
      return (int)Math.Round(next * 100);
    } finally {
      if (endpoint != null) Marshal.ReleaseComObject(endpoint);
      if (device != null) Marshal.ReleaseComObject(device);
      if (enumerator != null) Marshal.ReleaseComObject(enumerator);
    }
  }
}
[ComImport, Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IBitaPeak {
  void GetPeakValue(out float peak);
  void GetMeteringChannelCount(out uint count);
  void GetChannelsPeakValues(uint count, [Out, MarshalAs(UnmanagedType.LPArray, SizeParamIndex=0)] float[] peaks);
  void QueryHardwareSupport(out uint mask);
}
public class BitaPeakMeter : IDisposable {
  IBitaEnumerator enumerator; IBitaDevice device; object meterObject, volumeObject;
  IBitaPeak meter; IBitaVolume volume; DateTime refresh;
  public float Read() {
    if (meter == null || DateTime.UtcNow >= refresh) {
      Dispose(); enumerator = (IBitaEnumerator)new BitaEnumerator();
      enumerator.GetDefaultAudioEndpoint(0, 1, out device);
      Guid iid = typeof(IBitaPeak).GUID; device.Activate(ref iid, 23, IntPtr.Zero, out meterObject); meter = (IBitaPeak)meterObject;
      iid = typeof(IBitaVolume).GUID; device.Activate(ref iid, 23, IntPtr.Zero, out volumeObject); volume = (IBitaVolume)volumeObject;
      refresh = DateTime.UtcNow.AddSeconds(2);
    }
    float peak, level; bool muted; meter.GetPeakValue(out peak); volume.GetMasterVolumeLevelScalar(out level); volume.GetMute(out muted);
    return muted ? 0 : Math.Max(0, Math.Min(1, peak * level));
  }
  public void Dispose() {
    meter = null; volume = null;
    if (volumeObject != null) { Marshal.ReleaseComObject(volumeObject); volumeObject = null; }
    if (meterObject != null) { Marshal.ReleaseComObject(meterObject); meterObject = null; }
    if (device != null) { Marshal.ReleaseComObject(device); device = null; }
    if (enumerator != null) { Marshal.ReleaseComObject(enumerator); enumerator = null; }
  }
}
'@
}
