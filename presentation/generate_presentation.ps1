$ErrorActionPreference = "Stop"

$outputDir = Join-Path $PSScriptRoot ""
$outputPath = Join-Path $outputDir "Ticket_Management_System_Presentation.pptx"

$ppLayoutTitle = 1
$ppLayoutText = 2
$ppSaveAsOpenXMLPresentation = 24
$msoTrue = -1
$msoFalse = 0

function Set-RunFont($textRange, $fontName, $fontSize, $isBold = $false, $color = $null) {
  $textRange.Font.Name = $fontName
  if ($fontSize) { $textRange.Font.Size = $fontSize }
  $textRange.Font.Bold = $(if ($isBold) { $msoTrue } else { $msoFalse })
  if ($null -ne $color) { $textRange.Font.Color.RGB = $color }
}

function Format-Bullets($textRange, $fontName, $fontSize, $color) {
  for ($i = 1; $i -le $textRange.Paragraphs().Count; $i++) {
    $paragraph = $textRange.Paragraphs($i)
    $paragraph.ParagraphFormat.Bullet.Visible = $msoTrue
    $paragraph.ParagraphFormat.Bullet.Character = 8226
    $paragraph.ParagraphFormat.SpaceAfter = 8
    Set-RunFont $paragraph $fontName $fontSize $false $color
  }
}

function Add-AccentBar($slide, $rgbColor) {
  $bar = $slide.Shapes.AddShape(1, 0, 0, 960, 18)
  $bar.Fill.ForeColor.RGB = $rgbColor
  $bar.Line.Visible = $msoFalse
}

function Add-TitleSlide($presentation, $title, $subtitle) {
  $slide = $presentation.Slides.Add($presentation.Slides.Count + 1, $ppLayoutTitle)
  Add-AccentBar $slide 10053171
  $slide.FollowMasterBackground = $msoFalse
  $slide.Background.Fill.ForeColor.RGB = 15921906

  $slide.Shapes.Title.TextFrame.TextRange.Text = $title
  Set-RunFont $slide.Shapes.Title.TextFrame.TextRange "Aptos Display" 28 $true 3355443
  $slide.Shapes.Title.Left = 50
  $slide.Shapes.Title.Top = 100
  $slide.Shapes.Title.Width = 860

  $subtitleShape = $slide.Shapes.Placeholders.Item(2)
  $subtitleShape.TextFrame.TextRange.Text = $subtitle
  Set-RunFont $subtitleShape.TextFrame.TextRange "Aptos" 18 $false 5066061
  $subtitleShape.Left = 60
  $subtitleShape.Top = 220
  $subtitleShape.Width = 820

  $tag = $slide.Shapes.AddShape(1, 60, 320, 260, 46)
  $tag.Fill.ForeColor.RGB = 10053171
  $tag.Line.Visible = $msoFalse
  $tag.TextFrame.TextRange.Text = "Presentation-ready project summary"
  $tag.TextFrame.VerticalAnchor = 3
  $tag.TextFrame.TextRange.ParagraphFormat.Alignment = 2
  Set-RunFont $tag.TextFrame.TextRange "Aptos" 15 $true 16777215
}

function Add-BulletSlide($presentation, $title, $bullets, $note = $null) {
  $slide = $presentation.Slides.Add($presentation.Slides.Count + 1, $ppLayoutText)
  Add-AccentBar $slide 10053171
  $slide.FollowMasterBackground = $msoFalse
  $slide.Background.Fill.ForeColor.RGB = 16777215

  $titleShape = $slide.Shapes.Title
  $titleShape.TextFrame.TextRange.Text = $title
  Set-RunFont $titleShape.TextFrame.TextRange "Aptos Display" 24 $true 3355443
  $titleShape.Left = 42
  $titleShape.Top = 24
  $titleShape.Width = 860

  $bodyShape = $slide.Shapes.Placeholders.Item(2)
  $bodyShape.Left = 58
  $bodyShape.Top = 110
  $bodyShape.Width = 840
  $bodyShape.Height = 380
  $bodyShape.TextFrame.TextRange.Text = ($bullets -join "`r`n")
  Format-Bullets $bodyShape.TextFrame.TextRange "Aptos" 18 5066061

  if ($note) {
    $footer = $slide.Shapes.AddTextbox(1, 58, 500, 840, 30)
    $footer.TextFrame.TextRange.Text = $note
    Set-RunFont $footer.TextFrame.TextRange "Aptos" 11 $false 8947848
  }
}

function Add-TwoColumnSlide($presentation, $title, $leftTitle, $leftBullets, $rightTitle, $rightBullets) {
  $slide = $presentation.Slides.Add($presentation.Slides.Count + 1, 12)
  Add-AccentBar $slide 10053171
  $slide.FollowMasterBackground = $msoFalse
  $slide.Background.Fill.ForeColor.RGB = 16777215

  $titleShape = $slide.Shapes.AddTextbox(1, 42, 28, 860, 38)
  $titleShape.TextFrame.TextRange.Text = $title
  Set-RunFont $titleShape.TextFrame.TextRange "Aptos Display" 24 $true 3355443

  $leftBox = $slide.Shapes.AddShape(1, 48, 98, 390, 370)
  $leftBox.Fill.ForeColor.RGB = 15921906
  $leftBox.Line.Visible = $msoFalse
  $leftHead = $slide.Shapes.AddTextbox(1, 68, 118, 340, 28)
  $leftHead.TextFrame.TextRange.Text = $leftTitle
  Set-RunFont $leftHead.TextFrame.TextRange "Aptos Display" 18 $true 3355443
  $leftText = $slide.Shapes.AddTextbox(1, 68, 158, 330, 280)
  $leftText.TextFrame.TextRange.Text = ($leftBullets -join "`r`n")
  Format-Bullets $leftText.TextFrame.TextRange "Aptos" 16 5066061

  $rightBox = $slide.Shapes.AddShape(1, 474, 98, 390, 370)
  $rightBox.Fill.ForeColor.RGB = 15395562
  $rightBox.Line.Visible = $msoFalse
  $rightHead = $slide.Shapes.AddTextbox(1, 494, 118, 340, 28)
  $rightHead.TextFrame.TextRange.Text = $rightTitle
  Set-RunFont $rightHead.TextFrame.TextRange "Aptos Display" 18 $true 3355443
  $rightText = $slide.Shapes.AddTextbox(1, 494, 158, 330, 280)
  $rightText.TextFrame.TextRange.Text = ($rightBullets -join "`r`n")
  Format-Bullets $rightText.TextFrame.TextRange "Aptos" 16 5066061
}

if (-not (Test-Path $outputDir)) {
  New-Item -ItemType Directory -Path $outputDir | Out-Null
}

$powerPoint = $null
$presentation = $null

try {
  $powerPoint = New-Object -ComObject PowerPoint.Application
  $powerPoint.Visible = $msoTrue
  $presentation = $powerPoint.Presentations.Add()

  Add-TitleSlide $presentation `
    "Ticket Management System" `
    "Enterprise support workflow with ticket tracking, engineer proof handling, billing generation, payment verification, and role-based dashboards."

  Add-BulletSlide $presentation `
    "Problem And Goal" `
    @(
      "Manual support handling causes missed updates, slow closures, and weak accountability.",
      "Different stakeholders need different visibility: end users, engineers, admins, and main admin.",
      "Payments and proof verification are often disconnected from the ticket lifecycle.",
      "Goal: build one platform that handles issue reporting, resolution tracking, billing, and closure."
    ) `
    "Focus for this presentation: complete workflow instead of isolated screens."

  Add-BulletSlide $presentation `
    "Current System Scope" `
    @(
      "Frontend built in React with route-level role guards and dashboard-specific pages.",
      "Backend built with Express and MongoDB using controller, router, middleware, and model separation.",
      "Supported roles in the current app include user, company admin, engineer, admin, and main admin.",
      "The system exposes role-based operations for ticket creation, assignment, proof review, billing, and reports."
    ) `
    "Source references: frontend/src/App.jsx, backend/controllers, backend/routers."

  Add-TwoColumnSlide $presentation `
    "Architecture Overview" `
    "Frontend" `
    @(
      "React + Vite for responsive UI",
      "Zustand stores manage auth, ticket, admin, and main admin actions",
      "Axios handles API requests with shared client configuration",
      "Tailwind CSS is used for dashboard layouts and billing UI"
    ) `
    "Backend" `
    @(
      "Express API with role-based routers",
      "MongoDB models for tickets, proofs, invoices, notifications, and users",
      "Middleware for auth, authorization, uploads, security, and error handling",
      "Controllers enforce workflow rules and return structured responses"
    )

  Add-BulletSlide $presentation `
    "End-To-End Workflow" `
    @(
      "User creates and tracks support tickets from the user dashboard.",
      "Engineer receives assigned work, updates status, and uploads proof of resolution.",
      "Admin and main admin monitor tickets, proofs, and operational reports.",
      "After user approval or reopening logic, main admin can generate billing and start the payment cycle.",
      "Payment verification closes the loop by marking billing as paid and closing the ticket."
    ) `
    "This gives one audit trail from issue creation to financial closure."

  Add-BulletSlide $presentation `
    "Billing And Payment Module" `
    @(
      "Main admin billing management fetches eligible tickets and generates billing only when proof exists.",
      "Billing stores amount, description, generated date, billing status, and payment status.",
      "User billing page calculates taxable amount plus CGST and SGST and accepts transaction ID plus payment screenshot.",
      "Submitted payments move to main admin verification, where verification marks billing as paid and closes the ticket.",
      "Reports summarize total revenue, paid amount, pending payments, reopened tickets, and monthly revenue."
    ) `
    "Key implementation files: frontend/src/pages/User/BillingPaymentDetails.jsx and backend/controllers/mainAdmin.controller.js."

  Add-BulletSlide $presentation `
    "Business Value" `
    @(
      "Improves transparency because every actor sees the right data at the right stage.",
      "Reduces manual follow-up through a structured workflow for proofs, billing, and payment confirmation.",
      "Creates operational accountability with role-based ownership and ticket closure rules.",
      "Supports reporting decisions through revenue, pending payments, and ticket trend metrics.",
      "Provides a foundation for future production enhancements such as live notifications and deeper analytics."
    ) `
    "This is stronger than a basic helpdesk because it combines service flow with billing control."

  Add-BulletSlide $presentation `
    "Conclusion" `
    @(
      "The project is not only a ticket tracker; it is a full service-resolution and billing workflow.",
      "The most distinctive feature is the connection between engineer proof, invoice generation, payment submission, and ticket closure.",
      "The architecture is modular enough to extend with real-time updates, stronger reporting, and production deployment hardening.",
      "For the demo, highlight one ticket moving from creation to engineer proof to billing payment to closure."
    ) `
    "Suggested live demo path: User -> Engineer -> Main Admin -> Reports."

  if (Test-Path $outputPath) {
    Remove-Item $outputPath -Force
  }

  $presentation.SaveAs($outputPath, $ppSaveAsOpenXMLPresentation)
  $presentation.Close()
  $powerPoint.Quit()

  Write-Output "Presentation created: $outputPath"
}
finally {
  if ($presentation -ne $null) {
    try { $presentation.Close() } catch {}
  }
  if ($powerPoint -ne $null) {
    try { $powerPoint.Quit() } catch {}
  }
  [System.Runtime.Interopservices.Marshal]::ReleaseComObject($presentation) | Out-Null 2>$null
  [System.Runtime.Interopservices.Marshal]::ReleaseComObject($powerPoint) | Out-Null 2>$null
  [GC]::Collect()
  [GC]::WaitForPendingFinalizers()
}
