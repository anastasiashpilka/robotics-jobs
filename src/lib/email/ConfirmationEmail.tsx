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
  verifyUrl: string;
  frequency: string;
}

export default function ConfirmationEmail({ verifyUrl, frequency }: Props) {
  return (
    <Html>
      <Head />
      <Preview>Confirm your RoboJobs alert subscription</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={h1}>Confirm your job alert</Heading>
          <Text style={text}>
            You signed up for a <strong>{frequency}</strong> digest of new
            robotics jobs matching your criteria. Click below to confirm your
            subscription.
          </Text>
          <Button href={verifyUrl} style={button}>
            Confirm subscription
          </Button>
          <Hr style={hr} />
          <Text style={footer}>
            If you didn&apos;t request this, you can safely ignore this email.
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
const text = { fontSize: "15px", color: "#52525b", lineHeight: "1.6" };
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
