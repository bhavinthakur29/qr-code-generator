import { useState, useRef, useEffect, useCallback, ChangeEvent } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Upload,
  Download,
  Trash2,
  QrCode,
  Link,
  Type,
  Mail,
  Phone,
  Wifi,
  User,
  ArrowLeftRight,
  Copy,
  Check,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { useToast } from "@/hooks/use-toast";

type ContentTab = "url" | "text" | "email" | "phone" | "wifi" | "vcard";
type ErrorLevel = "L" | "M" | "Q" | "H";

interface WifiData {
  ssid: string;
  password: string;
  encryption: "WPA" | "WEP" | "nopass";
}

interface VCardData {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  organization: string;
  url: string;
}

function buildContentValue(
  tab: ContentTab,
  text: string,
  wifi: WifiData,
  vcard: VCardData,
  emailSubject: string
): string {
  switch (tab) {
    case "url":
    case "text":
      return text;
    case "email": {
      const subject = emailSubject
        ? `?subject=${encodeURIComponent(emailSubject)}`
        : "";
      return `mailto:${text}${subject}`;
    }
    case "phone":
      return `tel:${text}`;
    case "wifi":
      return `WIFI:T:${wifi.encryption};S:${wifi.ssid};P:${wifi.password};;`;
    case "vcard":
      return [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:${vcard.lastName};${vcard.firstName}`,
        `FN:${vcard.firstName} ${vcard.lastName}`,
        vcard.organization ? `ORG:${vcard.organization}` : "",
        vcard.phone ? `TEL:${vcard.phone}` : "",
        vcard.email ? `EMAIL:${vcard.email}` : "",
        vcard.url ? `URL:${vcard.url}` : "",
        "END:VCARD",
      ]
        .filter(Boolean)
        .join("\n");
    default:
      return text;
  }
}

function getPlaceholder(tab: ContentTab): string {
  switch (tab) {
    case "url":
      return "https://example.com";
    case "text":
      return "Enter any text...";
    case "email":
      return "someone@example.com";
    case "phone":
      return "+1 234 567 890";
    case "wifi":
      return "Network name";
    case "vcard":
      return "First name";
    default:
      return "";
  }
}

export default function Home() {
  const [tab, setTab] = useState<ContentTab>("url");
  const [text, setText] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [wifi, setWifi] = useState<WifiData>({
    ssid: "",
    password: "",
    encryption: "WPA",
  });
  const [vcard, setVcard] = useState<VCardData>({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    organization: "",
    url: "",
  });

  const [fgColor, setFgColor] = useState("#000000");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [errorLevel, setErrorLevel] = useState<ErrorLevel>("H");
  const [qrSize, setQrSize] = useState([512]);
  const [margin, setMargin] = useState([4]);

  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [logoImage, setLogoImage] = useState<HTMLImageElement | null>(null);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { toast } = useToast();

  const CANVAS_SIZE = 1024;
  const CENTER_RATIO = 0.22;

  const canGenerate =
    (tab === "url" && text.trim().length > 0) ||
    (tab === "text" && text.trim().length > 0) ||
    (tab === "email" && text.trim().length > 0) ||
    (tab === "phone" && text.trim().length > 0) ||
    (tab === "wifi" && wifi.ssid.trim().length > 0) ||
    (tab === "vcard" &&
      (vcard.firstName.trim().length > 0 ||
        vcard.lastName.trim().length > 0));

  const qrValue = buildContentValue(tab, text, wifi, vcard, emailSubject);

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setLogoDataUrl(dataUrl);
      const img = new Image();
      img.onload = () => setLogoImage(img);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const removeLogo = () => {
    setLogoDataUrl(null);
    setLogoImage(null);
  };

  const swapColors = () => {
    setFgColor(bgColor);
    setBgColor(fgColor);
  };

  const drawComposite = useCallback(() => {
    const canvas = canvasRef.current;
    const hiddenCanvas = document.getElementById(
      "hidden-qr-canvas"
    ) as HTMLCanvasElement | null;
    if (!canvas || !hiddenCanvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    if (!canGenerate) return;

    ctx.drawImage(hiddenCanvas, 0, 0, CANVAS_SIZE, CANVAS_SIZE);

    if (logoImage) {
      const center = CANVAS_SIZE / 2;
      const logoSize = CANVAS_SIZE * CENTER_RATIO;
      const radius = logoSize / 2;

      ctx.beginPath();
      ctx.arc(center, center, radius + 12, 0, Math.PI * 2);
      ctx.fillStyle = bgColor;
      ctx.fill();

      ctx.lineWidth = 8;
      ctx.strokeStyle = fgColor;
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.clip();

      const imgAspect = logoImage.width / logoImage.height;
      let drawW: number, drawH: number, drawX: number, drawY: number;

      if (imgAspect > 1) {
        drawH = logoSize;
        drawW = logoSize * imgAspect;
        drawX = center - drawW / 2;
        drawY = center - radius;
      } else {
        drawW = logoSize;
        drawH = logoSize / imgAspect;
        drawX = center - radius;
        drawY = center - drawH / 2;
      }

      ctx.drawImage(logoImage, drawX, drawY, drawW, drawH);
      ctx.restore();
    }
  }, [canGenerate, logoImage, fgColor, bgColor]);

  useEffect(() => {
    const timer = setTimeout(() => drawComposite(), 50);
    return () => clearTimeout(timer);
  }, [drawComposite]);

  const downloadQr = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "qr-code.png";
    a.click();
  };

  const copyToClipboard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );
      if (blob) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        setCopied(true);
        toast({ title: "Copied to clipboard" });
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      toast({
        title: "Copy failed",
        description: "Your browser may not support clipboard API.",
        variant: "destructive",
      });
    }
  };

  const handleTabChange = (value: string) => {
    setTab(value as ContentTab);
    setText("");
    setEmailSubject("");
    setWifi({ ssid: "", password: "", encryption: "WPA" });
    setVcard({
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      organization: "",
      url: "",
    });
  };

  return (
    <div className="min-h-[100dvh] w-full bg-background text-foreground transition-colors">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-primary" />
            <span className="text-lg font-bold tracking-tight">QR Studio</span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-5 lg:gap-12">
          {/* Left Column: Controls */}
          <div className="flex flex-col space-y-6 lg:col-span-3">
            <div className="space-y-1">
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Create your QR Code
              </h1>
              <p className="text-muted-foreground">
                Customize and download branded QR codes instantly.
              </p>
            </div>

            {/* Content Type Tabs */}
            <Tabs value={tab} onValueChange={handleTabChange}>
              <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6">
                <TabsTrigger value="url" className="gap-1.5 text-xs sm:text-sm">
                  <Link className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">URL</span>
                </TabsTrigger>
                <TabsTrigger value="text" className="gap-1.5 text-xs sm:text-sm">
                  <Type className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Text</span>
                </TabsTrigger>
                <TabsTrigger value="email" className="gap-1.5 text-xs sm:text-sm">
                  <Mail className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Email</span>
                </TabsTrigger>
                <TabsTrigger value="phone" className="gap-1.5 text-xs sm:text-sm">
                  <Phone className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Phone</span>
                </TabsTrigger>
                <TabsTrigger value="wifi" className="gap-1.5 text-xs sm:text-sm">
                  <Wifi className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">WiFi</span>
                </TabsTrigger>
                <TabsTrigger value="vcard" className="gap-1.5 text-xs sm:text-sm">
                  <User className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">vCard</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="url" className="mt-4 space-y-2">
                <Label htmlFor="qr-url">Destination URL</Label>
                <Input
                  id="qr-url"
                  placeholder={getPlaceholder("url")}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="h-12 text-base"
                />
              </TabsContent>

              <TabsContent value="text" className="mt-4 space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="qr-text">Text Content</Label>
                  <span className="text-xs text-muted-foreground">
                    {text.length} chars
                  </span>
                </div>
                <textarea
                  id="qr-text"
                  placeholder={getPlaceholder("text")}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={4}
                  className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </TabsContent>

              <TabsContent value="email" className="mt-4 space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="qr-email">Email Address</Label>
                  <Input
                    id="qr-email"
                    type="email"
                    placeholder={getPlaceholder("email")}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="h-12 text-base"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="qr-email-subject">Subject (optional)</Label>
                  <Input
                    id="qr-email-subject"
                    placeholder="Email subject line"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    className="h-12 text-base"
                  />
                </div>
              </TabsContent>

              <TabsContent value="phone" className="mt-4 space-y-2">
                <Label htmlFor="qr-phone">Phone Number</Label>
                <Input
                  id="qr-phone"
                  type="tel"
                  placeholder={getPlaceholder("phone")}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="h-12 text-base"
                />
              </TabsContent>

              <TabsContent value="wifi" className="mt-4 space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="wifi-ssid">Network Name (SSID)</Label>
                  <Input
                    id="wifi-ssid"
                    placeholder="WiFi network name"
                    value={wifi.ssid}
                    onChange={(e) =>
                      setWifi((p) => ({ ...p, ssid: e.target.value }))
                    }
                    className="h-12 text-base"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wifi-pass">Password</Label>
                  <Input
                    id="wifi-pass"
                    type="password"
                    placeholder="WiFi password"
                    value={wifi.password}
                    onChange={(e) =>
                      setWifi((p) => ({ ...p, password: e.target.value }))
                    }
                    className="h-12 text-base"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Encryption</Label>
                  <Select
                    value={wifi.encryption}
                    onValueChange={(v) =>
                      setWifi((p) => ({
                        ...p,
                        encryption: v as WifiData["encryption"],
                      }))
                    }
                  >
                    <SelectTrigger className="h-12">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="WPA">WPA/WPA2</SelectItem>
                      <SelectItem value="WEP">WEP</SelectItem>
                      <SelectItem value="nopass">None</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </TabsContent>

              <TabsContent value="vcard" className="mt-4 space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="vcard-first">First Name *</Label>
                    <Input
                      id="vcard-first"
                      placeholder="John"
                      value={vcard.firstName}
                      onChange={(e) =>
                        setVcard((p) => ({ ...p, firstName: e.target.value }))
                      }
                      className="h-12 text-base"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vcard-last">Last Name</Label>
                    <Input
                      id="vcard-last"
                      placeholder="Doe"
                      value={vcard.lastName}
                      onChange={(e) =>
                        setVcard((p) => ({ ...p, lastName: e.target.value }))
                      }
                      className="h-12 text-base"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vcard-phone">Phone</Label>
                    <Input
                      id="vcard-phone"
                      type="tel"
                      placeholder="+1 234 567 890"
                      value={vcard.phone}
                      onChange={(e) =>
                        setVcard((p) => ({ ...p, phone: e.target.value }))
                      }
                      className="h-12 text-base"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vcard-email">Email</Label>
                    <Input
                      id="vcard-email"
                      type="email"
                      placeholder="john@example.com"
                      value={vcard.email}
                      onChange={(e) =>
                        setVcard((p) => ({ ...p, email: e.target.value }))
                      }
                      className="h-12 text-base"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vcard-org">Organization</Label>
                    <Input
                      id="vcard-org"
                      placeholder="Company name"
                      value={vcard.organization}
                      onChange={(e) =>
                        setVcard((p) => ({
                          ...p,
                          organization: e.target.value,
                        }))
                      }
                      className="h-12 text-base"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vcard-url">Website</Label>
                    <Input
                      id="vcard-url"
                      placeholder="https://example.com"
                      value={vcard.url}
                      onChange={(e) =>
                        setVcard((p) => ({ ...p, url: e.target.value }))
                      }
                      className="h-12 text-base"
                    />
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            <Separator />

            {/* Center Logo */}
            <div className="space-y-3">
              <Label>Center Logo (optional)</Label>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant={logoDataUrl ? "outline" : "secondary"}
                  className="gap-2"
                  onClick={() => document.getElementById("logo-upload")?.click()}
                >
                  <Upload className="h-4 w-4" />
                  {logoDataUrl ? "Change Logo" : "Upload Logo"}
                </Button>
                <input
                  id="logo-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
                {logoDataUrl && (
                  <>
                    <div className="h-10 w-10 overflow-hidden rounded-md border">
                      <img
                        src={logoDataUrl}
                        alt="Logo preview"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={removeLogo}
                    >
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                      Remove
                    </Button>
                  </>
                )}
              </div>
            </div>

            <Separator />

            {/* QR Options */}
            <div className="space-y-5">
              <Label className="text-base font-semibold">Customize</Label>

              {/* Colors */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label
                    htmlFor="fg-color"
                    className="text-xs text-muted-foreground"
                  >
                    Foreground
                  </Label>
                  <div className="flex items-center gap-2">
                    <input
                      id="fg-color"
                      type="color"
                      value={fgColor}
                      onChange={(e) => setFgColor(e.target.value)}
                      className="h-9 w-9 shrink-0 cursor-pointer rounded-md border border-input"
                    />
                    <Input
                      value={fgColor}
                      onChange={(e) => setFgColor(e.target.value)}
                      className="h-9 flex-1 font-mono text-xs"
                      maxLength={7}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="bg-color"
                    className="text-xs text-muted-foreground"
                  >
                    Background
                  </Label>
                  <div className="flex items-center gap-2">
                    <input
                      id="bg-color"
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="h-9 w-9 shrink-0 cursor-pointer rounded-md border border-input"
                    />
                    <Input
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="h-9 flex-1 font-mono text-xs"
                      maxLength={7}
                    />
                  </div>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                className="gap-2 self-start"
                onClick={swapColors}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Swap Colors
              </Button>

              {/* Error Correction Level */}
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">
                  Error Correction
                </Label>
                <Select
                  value={errorLevel}
                  onValueChange={(v) => setErrorLevel(v as ErrorLevel)}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="L">Low (7% recovery)</SelectItem>
                    <SelectItem value="M">Medium (15% recovery)</SelectItem>
                    <SelectItem value="Q">Quartile (25% recovery)</SelectItem>
                    <SelectItem value="H">
                      High (30%) — Best for logos
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Size */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-muted-foreground">Size</Label>
                  <span className="text-xs text-muted-foreground">
                    {qrSize[0]}px
                  </span>
                </div>
                <Slider
                  value={qrSize}
                  onValueChange={setQrSize}
                  min={128}
                  max={1024}
                  step={64}
                  className="w-full"
                />
              </div>

              {/* Margin */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-muted-foreground">
                    Margin
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    {margin[0]} modules
                  </span>
                </div>
                <Slider
                  value={margin}
                  onValueChange={setMargin}
                  min={0}
                  max={10}
                  step={1}
                  className="w-full"
                />
              </div>
            </div>

            <Separator />

            {/* Action Buttons */}
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                className="flex-1 gap-2 text-base font-semibold shadow-lg transition-shadow hover:shadow-xl"
                disabled={!canGenerate}
                onClick={downloadQr}
              >
                <Download className="h-5 w-5" />
                Download PNG
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="gap-2"
                disabled={!canGenerate}
                onClick={copyToClipboard}
              >
                {copied ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          </div>

          {/* Right Column: Preview */}
          <div className="flex items-start justify-center lg:col-span-2 lg:sticky lg:top-20">
            <Card className="flex aspect-square w-full max-w-[400px] items-center justify-center border-2 p-6 shadow-xl sm:p-10">
              {/* Hidden QR Code */}
              <div className="hidden">
                <QRCodeCanvas
                  id="hidden-qr-canvas"
                  value={qrValue || "https://example.com"}
                  size={CANVAS_SIZE}
                  level={errorLevel}
                  fgColor={fgColor}
                  bgColor={bgColor}
                  marginSize={margin[0]}
                />
              </div>

              {canGenerate ? (
                <canvas
                  ref={canvasRef}
                  width={CANVAS_SIZE}
                  height={CANVAS_SIZE}
                  className="h-full w-full object-contain rounded-lg"
                />
              ) : (
                <div className="flex flex-col items-center justify-center space-y-4 text-center opacity-30">
                  <QrCode className="h-20 w-20 sm:h-24 sm:w-24" />
                  <p className="text-sm font-medium sm:text-base">
                    Your QR code will appear here
                  </p>
                </div>
              )}
            </Card>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        <p>
          Built by{" "}
          <a
            href="https://teksquad.tech/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline underline-offset-4 hover:text-primary transition-colors"
          >
            TekSquad
          </a>
        </p>
      </footer>
    </div>
  );
}
