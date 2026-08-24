package com.sanika.luxurystay1.util;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

// A dependency-free, single-page PDF writer. The project has no PDF library
// on the classpath (itext/pdfbox etc.), so this hand-writes minimal, valid
// PDF syntax — enough for a clean one-page invoice. Good enough for the
// "PDF Invoice Generation" bonus feature without adding a new Maven
// dependency (this environment can't resolve new dependencies offline).
public class SimplePdfGenerator {

    public static byte[] generateInvoice(String title, List<String> lines) {
        try {
            ByteArrayOutputStream pdf = new ByteArrayOutputStream();
            List<Integer> offsets = new ArrayList<>();

            write(pdf, "%PDF-1.4\n");

            // 1: Catalog
            offsets.add(pdf.size());
            write(pdf, "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

            // 2: Pages
            offsets.add(pdf.size());
            write(pdf, "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

            // 3: Page
            offsets.add(pdf.size());
            write(pdf, "3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> "
                    + "/MediaBox [0 0 612 792] /Contents 5 0 R >>\nendobj\n");

            // 4: Font
            offsets.add(pdf.size());
            write(pdf, "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");

            // 5: Content stream
            StringBuilder content = new StringBuilder();
            content.append("BT\n/F1 16 Tf\n50 740 Td\n(").append(escape(title)).append(") Tj\n");
            content.append("/F1 11 Tf\n");
            int y = 700;
            for (String line : lines) {
                content.append("1 0 0 1 50 ").append(y).append(" Tm\n(").append(escape(line)).append(") Tj\n");
                y -= 20;
            }
            content.append("ET");

            byte[] contentBytes = content.toString().getBytes(StandardCharsets.UTF_8);

            offsets.add(pdf.size());
            write(pdf, "5 0 obj\n<< /Length " + contentBytes.length + " >>\nstream\n");
            pdf.write(contentBytes);
            write(pdf, "\nendstream\nendobj\n");

            int xrefStart = pdf.size();
            int objectCount = offsets.size() + 1;

            write(pdf, "xref\n0 " + objectCount + "\n");
            write(pdf, "0000000000 65535 f \n");
            for (int offset : offsets) {
                write(pdf, String.format("%010d 00000 n \n", offset));
            }

            write(pdf, "trailer\n<< /Size " + objectCount + " /Root 1 0 R >>\n");
            write(pdf, "startxref\n" + xrefStart + "\n%%EOF");

            return pdf.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate PDF invoice", e);
        }
    }

    private static void write(ByteArrayOutputStream out, String s) throws Exception {
        out.write(s.getBytes(StandardCharsets.UTF_8));
    }

    private static String escape(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)");
    }
}
