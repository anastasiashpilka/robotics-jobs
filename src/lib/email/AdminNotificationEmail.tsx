import {
  Html,
  Head,
  Body,
  Container,
  Heading,
  Text,
  Button,
  Hr,
  Preview,
} from "@react-email/components";

interface Props {
  jobTitle: string;
  companyName: string;
  contactEmail: string;
  previewUrl: string;
}

export default function AdminNotificationEmail({
  jobTitle,
  companyName,
  contactEmail,
  previewUrl,
}: Props) {
  return (
    <Html>
      <Head />
      <Preview>New job submission: {jobTitle} at {companyName}</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={h1}>New job submission</Heading>
          <Text style={text}>
            <strong>Title:</strong> {jobTitle}
          </Text>
          <Text style={text}>
            <strong>Company:</strong> {companyName}
          </Text>
          <Text style={text}>
            <strong>Contact:</strong> {contactEmail}
          </Text>
          <Button href={previewUrl} style={button}>
            Preview listing (inactive)
          </Button>
          <Hr style={hr} />
          <Text style={footer}>
            To approve: open Drizzle Studio (`npm run db:studio`) or the Neon
            console and set is_active = true for this job.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const body = { backgroundColor: "#f4f4f5", fontFamily: "sans-serif" };
const container = {
  margin: "40px auto",
  padding: "24px",
  backgroundColor: "#ffffff",
  borderRadius: "8px",
  maxWidth: "520px",
};
const h1 = { fontSize: "22px", fontWeight: "700", color: "#09090b" };
const text = {
  fontSize: "15px",
  color: "#52525b",
  lineHeight: "1.6",
  margin: "8px 0",
};
const button = {
  display: "inline-block",
  backgroundColor: "#2563eb",
  color: "#ffffff",
  padding: "12px 24px",
  borderRadius: "6px",
  fontWeight: "600",
  fontSize: "15px",
  textDecoration: "none",
};
const hr = { borderColor: "#e4e4e7", margin: "24px 0" };
const footer = { fontSize: "13px", color: "#a1a1aa" };
