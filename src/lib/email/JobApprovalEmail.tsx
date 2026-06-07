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
  jobUrl: string;
}

export default function JobApprovalEmail({ jobTitle, companyName, jobUrl }: Props) {
  return (
    <Html>
      <Head />
      <Preview>Your listing is live — RoboJobs</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={h1}>Your listing is live!</Heading>
          <Text style={text}>
            Good news — <strong>{jobTitle}</strong> at <strong>{companyName}</strong> has been
            reviewed and is now live on RoboJobs.
          </Text>
          <Text style={text}>
            Robotics engineers worldwide can now find and apply to your role.
          </Text>
          <Button href={jobUrl} style={button}>
            View your listing →
          </Button>
          <Hr style={hr} />
          <Text style={footer}>
            Want more visibility?{" "}
            <a href="mailto:hello@robojobs.dev" style={link}>
              Contact us
            </a>{" "}
            about featured placement.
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
const link = { color: "#18181b" };
