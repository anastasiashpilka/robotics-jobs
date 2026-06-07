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
  Section,
} from "@react-email/components";

interface Props {
  jobTitle: string;
  companyName: string;
  rejectionNote: string;
  resubmitUrl: string;
}

export default function JobRejectionEmail({
  jobTitle,
  companyName,
  rejectionNote,
  resubmitUrl,
}: Props) {
  return (
    <Html>
      <Head />
      <Preview>Action needed on your RoboJobs listing</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={h1}>Your listing needs attention</Heading>
          <Text style={text}>
            We reviewed <strong>{jobTitle}</strong> at <strong>{companyName}</strong> and were
            unable to approve it in its current form.
          </Text>

          <Section style={noteBox}>
            <Text style={noteLabel}>Feedback from our team:</Text>
            <Text style={noteText}>{rejectionNote}</Text>
          </Section>

          <Text style={text}>
            Please make the requested changes and resubmit your listing. It only takes a few
            minutes.
          </Text>
          <Button href={resubmitUrl} style={button}>
            Resubmit your listing →
          </Button>
          <Hr style={hr} />
          <Text style={footer}>
            Questions? Reply to this email and we&apos;ll help you get your listing live.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const body = { backgroundColor: "#f4f4f5", fontFamily: "sans-serif" };
const container = {
  margin: "40px auto",
  padding: "32px 24px",
  backgroundColor: "#ffffff",
  borderRadius: "8px",
  maxWidth: "520px",
};
const h1 = { fontSize: "22px", fontWeight: "700", color: "#09090b", margin: "0 0 16px" };
const text = { fontSize: "15px", color: "#52525b", lineHeight: "1.6", margin: "0 0 12px" };
const noteBox = {
  backgroundColor: "#fff7ed",
  border: "1px solid #fed7aa",
  borderRadius: "6px",
  padding: "16px",
  margin: "16px 0",
};
const noteLabel = {
  fontSize: "12px",
  fontWeight: "600",
  color: "#9a3412",
  textTransform: "uppercase" as const,
  letterSpacing: "0.05em",
  margin: "0 0 8px",
};
const noteText = { fontSize: "14px", color: "#7c2d12", lineHeight: "1.6", margin: 0 };
const button = {
  display: "inline-block",
  backgroundColor: "#18181b",
  color: "#ffffff",
  padding: "10px 20px",
  borderRadius: "6px",
  fontSize: "14px",
  fontWeight: "600",
  textDecoration: "none",
  margin: "8px 0 16px",
};
const hr = { borderColor: "#e4e4e7", margin: "24px 0" };
const footer = { fontSize: "13px", color: "#a1a1aa", margin: 0 };
